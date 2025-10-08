use anchor_lang::prelude::*;

declare_id!("DCMMjuyhrkgarUWJt2huMT31DdYMEgusiAUVesoD3yHb");

#[program]
pub mod scalable_lottery {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
