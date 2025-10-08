use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("GSePkqjJYJDj2vGbJexHwY63tChzLuYgJzebL6aisiLX");

#[program]
pub mod glockslotto {
    use super::*;

    pub fn create_lottery(
        ctx: Context<CreateLottery>,
        ticket_price: u64,
        numbers_per_ticket: u8,
        number_range: u8, // e.g., 1-49
        ends_at_slot: u64,
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        lottery.authority = ctx.accounts.authority.key();
        lottery.ticket_price = ticket_price;
        lottery.numbers_per_ticket = numbers_per_ticket;
        lottery.number_range = number_range;
        lottery.ends_at_slot = ends_at_slot;
        lottery.is_drawn = false;
        lottery.total_tickets = 0;
        lottery.jackpot_amount = 0;
        lottery.token_mint = ctx.accounts.token_mint.key();
        lottery.bump = ctx.bumps.lottery;
        Ok(())
    }

    pub fn buy_ticket(
        ctx: Context<BuyTicket>,
        player_numbers: Vec<u8>, // e.g., [7, 14, 23, 31, 42, 49]
    ) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        
        // Validate numbers
        require!(player_numbers.len() == lottery.numbers_per_ticket as usize, CustomError::InvalidNumberCount);
        for num in &player_numbers {
            require!(*num >= 1 && *num <= lottery.number_range, CustomError::NumberOutOfRange);
        }
        
        // Check for duplicates
        let mut sorted_numbers = player_numbers.clone();
        sorted_numbers.sort();
        for i in 1..sorted_numbers.len() {
            require!(sorted_numbers[i] != sorted_numbers[i-1], CustomError::DuplicateNumbers);
        }

        // Transfer token payment to escrow
        let cpi_accounts = Transfer {
            from: ctx.accounts.player_token_account.to_account_info(),
            to: ctx.accounts.escrow_token_account.to_account_info(),
            authority: ctx.accounts.payer.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::transfer(cpi_ctx, lottery.ticket_price)?;

        // Create ticket account
        let ticket = &mut ctx.accounts.ticket;
        ticket.lottery = lottery.key();
        ticket.player = ctx.accounts.payer.key();
        ticket.numbers = player_numbers;
        ticket.ticket_id = lottery.total_tickets;
        ticket.is_winner = false;
        ticket.match_count = 0;
        ticket.prize_claimed = false;

        lottery.total_tickets += 1;
        lottery.jackpot_amount += lottery.ticket_price;

        Ok(())
    }

    pub fn draw_numbers(ctx: Context<DrawNumbers>) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        require!(!lottery.is_drawn, CustomError::AlreadyDrawn);
        require!(lottery.total_tickets > 0, CustomError::NoTickets);

        // Request VRF randomness (implementation depends on provider)
        // This would typically call Chainlink VRF or Switchboard
        // For now, we'll use a simple pseudo-random approach for demo
        lottery.is_drawn = true;
        Ok(())
    }

    pub fn fulfill_draw(ctx: Context<FulfillDraw>, randomness: [u8; 32]) -> Result<()> {
        let lottery = &mut ctx.accounts.lottery;
        require!(!lottery.is_drawn, CustomError::AlreadyDrawn);

        // Generate winning numbers from randomness
        let mut winning_numbers = Vec::new();
        let mut used_numbers = std::collections::HashSet::new();
        
        for i in 0..lottery.numbers_per_ticket {
            let mut attempts = 0;
            loop {
                if attempts > 100 {
                    return Err(CustomError::RandomnessExhausted.into());
                }
                
                // Use different parts of randomness for each number
                let rand_bytes = &randomness[(i as usize * 4)..((i as usize + 1) * 4)];
                let rand_val = u32::from_le_bytes(rand_bytes.try_into().unwrap());
                let candidate = (rand_val % lottery.number_range as u32) as u8 + 1;
                
                if !used_numbers.contains(&candidate) {
                    winning_numbers.push(candidate);
                    used_numbers.insert(candidate);
                    break;
                }
                attempts += 1;
            }
        }
        
        winning_numbers.sort();
        lottery.winning_numbers = winning_numbers;
        lottery.is_drawn = true;

        Ok(())
    }

    pub fn check_ticket(ctx: Context<CheckTicket>) -> Result<()> {
        let lottery = &ctx.accounts.lottery;
        let ticket = &mut ctx.accounts.ticket;
        
        require!(lottery.is_drawn, CustomError::NotDrawn);
        require!(!ticket.is_winner, CustomError::AlreadyChecked);

        // Count matches
        let mut match_count = 0;
        for player_num in &ticket.numbers {
            if lottery.winning_numbers.contains(player_num) {
                match_count += 1;
            }
        }

        ticket.match_count = match_count;
        ticket.is_winner = match_count >= 3; // Minimum 3 matches to win

        Ok(())
    }

    pub fn claim_prize(ctx: Context<ClaimPrize>) -> Result<()> {
        let lottery = &ctx.accounts.lottery;
        let ticket = &mut ctx.accounts.ticket;
        
        require!(lottery.is_drawn, CustomError::NotDrawn);
        require!(ticket.is_winner, CustomError::NotWinner);
        require!(!ticket.prize_claimed, CustomError::PrizeAlreadyClaimed);

        // Calculate prize based on match count
        let prize_amount = match ticket.match_count {
            6 => lottery.jackpot_amount * 80 / 100, // 80% of jackpot
            5 => lottery.jackpot_amount * 10 / 100, // 10% of jackpot
            4 => lottery.jackpot_amount * 5 / 100,  // 5% of jackpot
            3 => lottery.jackpot_amount * 2 / 100,   // 2% of jackpot
            _ => 0,
        };

        require!(prize_amount > 0, CustomError::NoPrize);

        // Transfer token prize to winner
        let cpi_accounts = Transfer {
            from: ctx.accounts.escrow_token_account.to_account_info(),
            to: ctx.accounts.winner_token_account.to_account_info(),
            authority: ctx.accounts.lottery_authority.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, &[&[b"lottery", ctx.accounts.lottery.authority.as_ref(), &[ctx.accounts.lottery.bump]]]);
        
        token::transfer(cpi_ctx, prize_amount)?;

        ticket.prize_claimed = true;

        Ok(())
    }
}

#[account]
pub struct Lottery {
    pub authority: Pubkey,
    pub ticket_price: u64,
    pub numbers_per_ticket: u8,    // e.g., 6
    pub number_range: u8,          // e.g., 49 (numbers 1-49)
    pub ends_at_slot: u64,
    pub total_tickets: u64,
    pub jackpot_amount: u64,
    pub winning_numbers: Vec<u8>,   // e.g., [3, 7, 15, 28, 35, 42]
    pub is_drawn: bool,
    pub token_mint: Pubkey,        // Your custom SOL token mint
    pub bump: u8,
}

#[account]
pub struct Ticket {
    pub lottery: Pubkey,
    pub player: Pubkey,
    pub numbers: Vec<u8>,          // Player's chosen numbers
    pub ticket_id: u64,
    pub match_count: u8,
    pub is_winner: bool,
    pub prize_claimed: bool,
}

#[derive(Accounts)]
pub struct CreateLottery<'info> {
    #[account(init, payer = authority, space = 8 + 200, seeds=[b"lottery", authority.key().as_ref()], bump)]
    pub lottery: Account<'info, Lottery>,
    #[account(mut)]
    pub authority: Signer<'info>,
    /// CHECK: Your custom SOL token mint
    pub token_mint: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct BuyTicket<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    #[account(init, payer = payer, space = 8 + 100, seeds=[b"ticket", lottery.key().as_ref(), payer.key().as_ref()], bump)]
    pub ticket: Account<'info, Ticket>,
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut)]
    pub player_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub escrow_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct DrawNumbers<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    pub authority: Signer<'info>,
    // VRF accounts would go here
}

#[derive(Accounts)]
pub struct FulfillDraw<'info> {
    #[account(mut)]
    pub lottery: Account<'info, Lottery>,
    // VRF callback accounts
}

#[derive(Accounts)]
pub struct CheckTicket<'info> {
    #[account(mut)]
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
    pub winner_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub escrow_token_account: Account<'info, TokenAccount>,
    /// CHECK: lottery authority PDA
    #[account(seeds=[b"lottery", lottery.authority.as_ref()], bump = lottery.bump)]
    pub lottery_authority: AccountInfo<'info>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[error_code]
pub enum CustomError {
    #[msg("Invalid number count")]
    InvalidNumberCount,
    #[msg("Number out of range")]
    NumberOutOfRange,
    #[msg("Duplicate numbers not allowed")]
    DuplicateNumbers,
    #[msg("Lottery already drawn")]
    AlreadyDrawn,
    #[msg("No tickets sold")]
    NoTickets,
    #[msg("Lottery not drawn yet")]
    NotDrawn,
    #[msg("Not a winner")]
    NotWinner,
    #[msg("Prize already claimed")]
    PrizeAlreadyClaimed,
    #[msg("No prize for this match count")]
    NoPrize,
    #[msg("Randomness exhausted")]
    RandomnessExhausted,
    #[msg("Ticket already checked")]
    AlreadyChecked,
}

