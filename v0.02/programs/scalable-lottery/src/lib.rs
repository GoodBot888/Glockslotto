use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("ScalableLottery2222222222222222222222222222222222");

#[program]
pub mod scalable_lottery {
    use super::*;

    /// Initialize a new lottery with admin controls
    pub fn initialize_lottery(
        ctx: Context<InitializeLottery>,
        ticket_price: u64,
        max_players_per_round: u32,
        draw_condition: DrawCondition,
        admin_fee_percentage: u8,
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        let clock = Clock::get()?;
        
        // Validate admin fee percentage (0-20%)
        require!(admin_fee_percentage <= 20, ErrorCode::InvalidFeePercentage);
        
        lottery.authority = ctx.accounts.authority.key();
        lottery.ticket_price = ticket_price;
        lottery.max_players_per_round = max_players_per_round;
        lottery.current_round = 1;
        lottery.total_rounds = 0; // Will be calculated based on total players
        lottery.total_tickets_sold = 0;
        lottery.jackpot_amount = 0;
        lottery.admin_fee_percentage = admin_fee_percentage;
        lottery.total_admin_fees = 0;
        lottery.draw_condition = draw_condition;
        lottery.status = LotteryStatus::Active;
        lottery.created_at = clock.unix_timestamp;
        lottery.bump = ctx.bumps.lottery;
        
        msg!("Lottery initialized with {} SOL ticket price and {}% admin fee", 
             ticket_price as f64 / 1_000_000_000.0, admin_fee_percentage);
        Ok(())
    }

    /// Buy a ticket for the current round
    pub fn buy_ticket(
        ctx: Context<BuyTicket>,
        player_numbers: Vec<u8>,
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        let ticket = &mut ctx.accounts.ticket;
        let clock = Clock::get()?;
        
        // Validate lottery is active
        require!(lottery.status == LotteryStatus::Active, ErrorCode::LotteryNotActive);
        
        // Validate player numbers
        require!(player_numbers.len() == 6, ErrorCode::InvalidNumberCount);
        require!(player_numbers.iter().all(|&n| n >= 1 && n <= 49), ErrorCode::NumberOutOfRange);
        
        // Check for duplicates
        let mut sorted_numbers = player_numbers.clone();
        sorted_numbers.sort();
        for i in 1..sorted_numbers.len() {
            require!(sorted_numbers[i] != sorted_numbers[i-1], ErrorCode::DuplicateNumbers);
        }
        
        // Check if current round is full
        if lottery.current_round_tickets >= lottery.max_players_per_round {
            // Advance to next round
            lottery.current_round += 1;
            lottery.current_round_tickets = 0;
            msg!("Advanced to round {}", lottery.current_round);
        }
        
        // Create ticket
        ticket.lottery = lottery.key();
        ticket.player = ctx.accounts.player.key();
        ticket.numbers = player_numbers;
        ticket.ticket_id = lottery.total_tickets_sold + 1;
        ticket.round = lottery.current_round;
        ticket.purchased_at = clock.unix_timestamp;
        ticket.is_winner = false;
        ticket.prize_claimed = false;
        ticket.bump = ctx.bumps.ticket;
        
        // Calculate fees and jackpot contribution
        let admin_fee = (lottery.ticket_price * lottery.admin_fee_percentage as u64) / 100;
        let jackpot_contribution = lottery.ticket_price - admin_fee;
        
        // Update lottery state
        lottery.total_tickets_sold += 1;
        lottery.current_round_tickets += 1;
        lottery.jackpot_amount += jackpot_contribution;
        lottery.total_admin_fees += admin_fee;
        
        // Check if draw condition is met
        if should_draw_lottery(&lottery, &clock)? {
            lottery.status = LotteryStatus::Drawing;
            msg!("Draw condition met! Starting lottery draw...");
        }
        
        msg!("Ticket purchased: ID {} in round {}", ticket.ticket_id, ticket.round);
        Ok(())
    }

    /// Admin function to set draw conditions
    pub fn set_draw_condition(
        ctx: Context<SetDrawCondition>,
        new_condition: DrawCondition,
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        
        // Only admin can call this
        require!(ctx.accounts.authority.key() == lottery.authority, ErrorCode::Unauthorized);
        
        lottery.draw_condition = new_condition;
        msg!("Draw condition updated by admin");
        Ok(())
    }

    /// Admin function to manually trigger draw
    pub fn manual_draw(
        ctx: Context<ManualDraw>,
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        
        // Only admin can call this
        require!(ctx.accounts.authority.key() == lottery.authority, ErrorCode::Unauthorized);
        
        lottery.status = LotteryStatus::Drawing;
        msg!("Manual draw triggered by admin");
        Ok(())
    }

    /// Draw winning numbers for current round
    pub fn draw_numbers(
        ctx: Context<DrawNumbers>,
        randomness: [u8; 32],
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        
        // Only admin can call this
        require!(ctx.accounts.authority.key() == lottery.authority, ErrorCode::Unauthorized);
        require!(lottery.status == LotteryStatus::Drawing, ErrorCode::LotteryNotDrawing);
        
        // Generate winning numbers using randomness
        let mut winning_numbers = Vec::new();
        let mut used_numbers = std::collections::HashSet::new();
        
        for i in 0..6 {
            let mut attempts = 0;
            loop {
                let random_index = (randomness[i * 4] as usize + randomness[i * 4 + 1] as usize + 
                                  randomness[i * 4 + 2] as usize + randomness[i * 4 + 3] as usize) % 49 + 1;
                
                if !used_numbers.contains(&random_index) {
                    winning_numbers.push(random_index as u8);
                    used_numbers.insert(random_index);
                    break;
                }
                
                attempts += 1;
                require!(attempts < 100, ErrorCode::RandomnessExhausted);
            }
        }
        
        lottery.winning_numbers = winning_numbers;
        lottery.status = LotteryStatus::Completed;
        
        msg!("Winning numbers drawn: {:?}", lottery.winning_numbers);
        Ok(())
    }

    /// Check if a ticket is a winner
    pub fn check_ticket(
        ctx: Context<CheckTicket>,
    ) -> Result<()> {
        let lottery = &ctx.accounts.lottery;
        let ticket = &mut ctx.accounts.ticket;
        
        require!(lottery.status == LotteryStatus::Completed, ErrorCode::LotteryNotCompleted);
        
        // Count matching numbers
        let mut match_count = 0;
        for &player_num in &ticket.numbers {
            if lottery.winning_numbers.contains(&player_num) {
                match_count += 1;
            }
        }
        
        ticket.match_count = match_count;
        ticket.is_winner = match_count >= 3; // 3+ matches = winner
        
        msg!("Ticket {} has {} matches", ticket.ticket_id, match_count);
        Ok(())
    }

    /// Claim prize for winning ticket
    pub fn claim_prize(
        ctx: Context<ClaimPrize>,
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        let ticket = &mut ctx.accounts.ticket;
        
        require!(ticket.is_winner, ErrorCode::NotWinner);
        require!(!ticket.prize_claimed, ErrorCode::PrizeAlreadyClaimed);
        
        // Calculate prize based on match count
        let prize_amount = calculate_prize(ticket.match_count, lottery.jackpot_amount)?;
        
        // Transfer prize to winner
        let transfer_instruction = Transfer {
            from: ctx.accounts.escrow_account.to_account_info(),
            to: ctx.accounts.winner_account.to_account_info(),
            authority: ctx.accounts.lottery_authority.to_account_info(),
        };
        
        let cpi_ctx = CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            transfer_instruction,
        );
        
        token::transfer(cpi_ctx, prize_amount)?;
        
        ticket.prize_claimed = true;
        lottery.jackpot_amount -= prize_amount;
        
        msg!("Prize of {} lamports claimed by ticket {}", prize_amount, ticket.ticket_id);
        Ok(())
    }

    /// Admin function to withdraw collected fees
    pub fn withdraw_admin_fees(
        ctx: Context<WithdrawAdminFees>,
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        
        // Only admin can call this
        require!(ctx.accounts.authority.key() == lottery.authority, ErrorCode::Unauthorized);
        
        let withdraw_amount = lottery.total_admin_fees;
        require!(withdraw_amount > 0, ErrorCode::NoFeesToWithdraw);
        
        // Transfer fees to admin
        **ctx.accounts.admin_account.try_borrow_mut_lamports()? += withdraw_amount;
        **ctx.accounts.lottery_account.try_borrow_mut_lamports()? -= withdraw_amount;
        
        lottery.total_admin_fees = 0;
        
        msg!("Admin withdrew {} lamports in fees", withdraw_amount);
        Ok(())
    }

    /// Admin function to update fee percentage
    pub fn update_fee_percentage(
        ctx: Context<UpdateFeePercentage>,
        new_fee_percentage: u8,
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        
        // Only admin can call this
        require!(ctx.accounts.authority.key() == lottery.authority, ErrorCode::Unauthorized);
        
        // Validate new fee percentage (0-20%)
        require!(new_fee_percentage <= 20, ErrorCode::InvalidFeePercentage);
        
        lottery.admin_fee_percentage = new_fee_percentage;
        
        msg!("Admin fee percentage updated to {}%", new_fee_percentage);
        Ok(())
    }
}

// Helper function to check if lottery should be drawn
fn should_draw_lottery(lottery: &Lottery, clock: &Clock) -> Result<bool> {
    match &lottery.draw_condition {
        DrawCondition::TimeOnly(time_condition) => {
            Ok(clock.unix_timestamp >= time_condition.draw_timestamp)
        },
        DrawCondition::BalanceOnly(balance_condition) => {
            Ok(lottery.jackpot_amount >= balance_condition.target_lamports)
        },
        DrawCondition::Hybrid { time, balance } => {
            Ok(clock.unix_timestamp >= time.draw_timestamp || 
               lottery.jackpot_amount >= balance.target_lamports)
        },
        DrawCondition::Manual => Ok(false),
    }
}

// Helper function to calculate prize amount
fn calculate_prize(match_count: u8, jackpot_amount: u64) -> Result<u64> {
    match match_count {
        6 => Ok(jackpot_amount), // Jackpot
        5 => Ok(jackpot_amount / 10), // 10% of jackpot
        4 => Ok(jackpot_amount / 100), // 1% of jackpot
        3 => Ok(jackpot_amount / 1000), // 0.1% of jackpot
        _ => Err(ErrorCode::NoPrize.into()),
    }
}

#[derive(Accounts)]
pub struct InitializeLottery<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Lottery::INIT_SPACE,
        seeds = [b"lottery"],
        bump
    )]
    pub lottery: Account<'info, Lottery>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct BuyTicket<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    
    #[account(
        init,
        payer = player,
        space = 8 + Ticket::INIT_SPACE,
        seeds = [b"ticket", lottery.key().as_ref(), player.key().as_ref()],
        bump
    )]
    pub ticket: Account<'info, Ticket>,
    
    #[account(mut)]
    pub player: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetDrawCondition<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct ManualDraw<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct DrawNumbers<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct CheckTicket<'info> {
    pub lottery: Account<'info, Lottery>,
    
    #[account(mut)]
    pub ticket: Account<'info, Ticket>,
}

#[derive(Accounts)]
pub struct ClaimPrize<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    
    #[account(mut)]
    pub ticket: Account<'info, Ticket>,
    
    #[account(mut)]
    pub winner: Signer<'info>,
    
    #[account(mut)]
    pub winner_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub escrow_account: Account<'info, TokenAccount>,
    
    /// CHECK: This is the lottery authority
    pub lottery_authority: UncheckedAccount<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct WithdrawAdminFees<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    #[account(mut)]
    pub admin_account: SystemAccount<'info>,
    
    #[account(mut)]
    pub lottery_account: SystemAccount<'info>,
}

#[derive(Accounts)]
pub struct UpdateFeePercentage<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    
    pub authority: Signer<'info>,
}

#[account]
pub struct Lottery {
    pub authority: Pubkey,
    pub ticket_price: u64,
    pub max_players_per_round: u32,
    pub current_round: u32,
    pub total_rounds: u32,
    pub current_round_tickets: u32,
    pub total_tickets_sold: u64,
    pub jackpot_amount: u64,
    pub admin_fee_percentage: u8,
    pub total_admin_fees: u64,
    pub draw_condition: DrawCondition,
    pub status: LotteryStatus,
    pub winning_numbers: Vec<u8>,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
pub struct Ticket {
    pub lottery: Pubkey,
    pub player: Pubkey,
    pub numbers: Vec<u8>,
    pub ticket_id: u64,
    pub round: u32,
    pub match_count: u8,
    pub is_winner: bool,
    pub prize_claimed: bool,
    pub purchased_at: i64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub enum DrawCondition {
    TimeOnly(TimeCondition),
    BalanceOnly(BalanceCondition),
    Hybrid { time: TimeCondition, balance: BalanceCondition },
    Manual,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct TimeCondition {
    pub draw_timestamp: i64,
    pub timezone: String,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct BalanceCondition {
    pub target_lamports: u64,
    pub min_participants: u32,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq)]
pub enum LotteryStatus {
    Active,
    Drawing,
    Completed,
    Paused,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Invalid number count")]
    InvalidNumberCount,
    #[msg("Number out of range")]
    NumberOutOfRange,
    #[msg("Duplicate numbers not allowed")]
    DuplicateNumbers,
    #[msg("Lottery not active")]
    LotteryNotActive,
    #[msg("Lottery not drawing")]
    LotteryNotDrawing,
    #[msg("Lottery not completed")]
    LotteryNotCompleted,
    #[msg("Not a winner")]
    NotWinner,
    #[msg("Prize already claimed")]
    PrizeAlreadyClaimed,
    #[msg("No prize for this match count")]
    NoPrize,
    #[msg("Randomness exhausted")]
    RandomnessExhausted,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Invalid fee percentage")]
    InvalidFeePercentage,
    #[msg("No fees to withdraw")]
    NoFeesToWithdraw,
}

// Space calculations
impl Lottery {
    pub const INIT_SPACE: usize = 32 + 8 + 4 + 4 + 4 + 4 + 8 + 8 + 1 + 8 + 1 + 1 + 32 + 1 + 8 + 1;
}

impl Ticket {
    pub const INIT_SPACE: usize = 32 + 32 + 32 + 8 + 4 + 1 + 1 + 1 + 8 + 1;
}
