use anchor_lang::prelude::*;

use crate::{constants::*, state::Drop};

/// Creator ends a drop and gets back the unclaimed SOL plus rent.
#[derive(Accounts)]
pub struct CloseDrop<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(
        mut,
        close = creator,
        has_one = creator,
        seeds = [DROP_SEED, creator.key().as_ref(), &drop.id.to_le_bytes()],
        bump = drop.bump
    )]
    pub drop: Account<'info, Drop>,
}

pub fn handle_close_drop(_ctx: Context<CloseDrop>) -> Result<()> {
    msg!("Drop closed");
    Ok(())
}
