use anchor_lang::prelude::*;

use super::geo::distance_m;
use crate::{
    constants::*,
    error::GeodropError,
    state::{Claim, Drop},
};

#[derive(Accounts)]
pub struct ClaimDrop<'info> {
    #[account(mut)]
    pub claimer: Signer<'info>,
    #[account(
        mut,
        seeds = [DROP_SEED, drop.creator.as_ref(), &drop.id.to_le_bytes()],
        bump = drop.bump
    )]
    pub drop: Account<'info, Drop>,
    /// Created on first claim; `init` fails if this wallet already claimed.
    #[account(
        init,
        payer = claimer,
        space = 8 + Claim::INIT_SPACE,
        seeds = [CLAIM_SEED, drop.key().as_ref(), claimer.key().as_ref()],
        bump
    )]
    pub claim: Account<'info, Claim>,
    pub system_program: Program<'info, System>,
}

pub fn handle_claim_drop(
    ctx: Context<ClaimDrop>,
    lat_e6: i32,
    lng_e6: i32,
    photo_hash: [u8; 32],
) -> Result<()> {
    require!(
        (-MAX_LAT_E6..=MAX_LAT_E6).contains(&lat_e6) && (-MAX_LNG_E6..=MAX_LNG_E6).contains(&lng_e6),
        GeodropError::InvalidCoordinates
    );

    let drop = &mut ctx.accounts.drop;
    require!(drop.claimed < drop.max_claims, GeodropError::DropEmpty);

    let distance = distance_m(drop.lat_e6, drop.lng_e6, lat_e6, lng_e6);
    msg!("Claimer is {} m from drop (radius {} m)", distance as u32, drop.radius_m);
    require!(distance <= drop.radius_m as f64, GeodropError::TooFar);

    drop.claimed = drop.claimed.checked_add(1).ok_or(GeodropError::Overflow)?;
    let amount = drop.amount_per_claim;

    let claim = &mut ctx.accounts.claim;
    claim.drop = drop.key();
    claim.claimer = ctx.accounts.claimer.key();
    claim.photo_hash = photo_hash;
    claim.lat_e6 = lat_e6;
    claim.lng_e6 = lng_e6;
    claim.distance_m = distance as u32;
    claim.claimed_at = Clock::get()?.unix_timestamp;
    claim.bump = ctx.bumps.claim;

    // The drop account is owned by this program, so it can move lamports directly.
    ctx.accounts.drop.sub_lamports(amount)?;
    ctx.accounts.claimer.add_lamports(amount)?;

    msg!("Paid {} lamports", amount);
    Ok(())
}
