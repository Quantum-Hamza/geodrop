use anchor_lang::prelude::*;

use crate::{constants::*, error::GeodropError, state::Drop};

#[derive(Accounts)]
#[instruction(id: u64)]
pub struct CreateDrop<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(
        init,
        payer = creator,
        space = 8 + Drop::INIT_SPACE,
        seeds = [DROP_SEED, creator.key().as_ref(), &id.to_le_bytes()],
        bump
    )]
    pub drop: Account<'info, Drop>,
    pub system_program: Program<'info, System>,
}

#[allow(clippy::too_many_arguments)]
pub fn handle_create_drop(
    ctx: Context<CreateDrop>,
    id: u64,
    title: String,
    lat_e6: i32,
    lng_e6: i32,
    radius_m: u16,
    amount_per_claim: u64,
    max_claims: u16,
) -> Result<()> {
    require!(title.len() <= MAX_TITLE_LEN, GeodropError::TitleTooLong);
    require!(
        (-MAX_LAT_E6..=MAX_LAT_E6).contains(&lat_e6) && (-MAX_LNG_E6..=MAX_LNG_E6).contains(&lng_e6),
        GeodropError::InvalidCoordinates
    );
    require!(
        (MIN_RADIUS_M..=MAX_RADIUS_M).contains(&radius_m),
        GeodropError::InvalidRadius
    );
    require!((1..=MAX_CLAIMS).contains(&max_claims), GeodropError::InvalidMaxClaims);
    require!(amount_per_claim > 0, GeodropError::InvalidAmount);

    let total = amount_per_claim
        .checked_mul(max_claims as u64)
        .ok_or(GeodropError::Overflow)?;

    let drop = &mut ctx.accounts.drop;
    drop.creator = ctx.accounts.creator.key();
    drop.id = id;
    drop.title = title;
    drop.lat_e6 = lat_e6;
    drop.lng_e6 = lng_e6;
    drop.radius_m = radius_m;
    drop.amount_per_claim = amount_per_claim;
    drop.max_claims = max_claims;
    drop.claimed = 0;
    drop.created_at = Clock::get()?.unix_timestamp;
    drop.bump = ctx.bumps.drop;

    // Fund the drop: the prize pool sits in the drop account on top of its rent.
    let cpi_accounts = anchor_lang::system_program::Transfer {
        from: ctx.accounts.creator.to_account_info(),
        to: ctx.accounts.drop.to_account_info(),
    };
    let cpi_ctx = CpiContext::new(anchor_lang::system_program::ID, cpi_accounts);
    anchor_lang::system_program::transfer(cpi_ctx, total)?;

    msg!("Drop {} created with {} lamports", id, total);
    Ok(())
}
