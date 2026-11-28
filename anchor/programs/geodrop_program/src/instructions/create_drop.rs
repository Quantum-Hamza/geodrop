use anchor_lang::prelude::*;

use crate::{constants::*, error::GeodropError, state::Drop};

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct CreateDropArgs {
    pub id: u64,
    pub title: String,
    pub lat_e6: i32,
    pub lng_e6: i32,
    pub radius_m: u16,
    pub amount_per_claim: u64,
    pub max_claims: u16,
    pub emoji: String,
    pub color: u8,
    pub hint: String,
    pub reward_message: String,
}

#[derive(Accounts)]
#[instruction(args: CreateDropArgs)]
pub struct CreateDrop<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(
        init,
        payer = creator,
        space = 8 + Drop::INIT_SPACE,
        seeds = [DROP_SEED, creator.key().as_ref(), &args.id.to_le_bytes()],
        bump
    )]
    pub drop: Account<'info, Drop>,
    pub system_program: Program<'info, System>,
}

pub fn handle_create_drop(ctx: Context<CreateDrop>, args: CreateDropArgs) -> Result<()> {
    require!(args.title.len() <= MAX_TITLE_LEN, GeodropError::TitleTooLong);
    require!(args.emoji.len() <= MAX_EMOJI_LEN, GeodropError::EmojiTooLong);
    require!(args.hint.len() <= MAX_HINT_LEN, GeodropError::HintTooLong);
    require!(args.reward_message.len() <= MAX_MESSAGE_LEN, GeodropError::MessageTooLong);
    require!(args.color < COLOR_COUNT, GeodropError::InvalidColor);
    require!(
        (-MAX_LAT_E6..=MAX_LAT_E6).contains(&args.lat_e6) && (-MAX_LNG_E6..=MAX_LNG_E6).contains(&args.lng_e6),
        GeodropError::InvalidCoordinates
    );
    require!(
        (MIN_RADIUS_M..=MAX_RADIUS_M).contains(&args.radius_m),
        GeodropError::InvalidRadius
    );
    require!((1..=MAX_CLAIMS).contains(&args.max_claims), GeodropError::InvalidMaxClaims);
    require!(args.amount_per_claim > 0, GeodropError::InvalidAmount);

    let total = args
        .amount_per_claim
        .checked_mul(args.max_claims as u64)
        .ok_or(GeodropError::Overflow)?;

    let drop = &mut ctx.accounts.drop;
    drop.creator = ctx.accounts.creator.key();
    drop.id = args.id;
    drop.title = args.title;
    drop.lat_e6 = args.lat_e6;
    drop.lng_e6 = args.lng_e6;
    drop.radius_m = args.radius_m;
    drop.amount_per_claim = args.amount_per_claim;
    drop.max_claims = args.max_claims;
    drop.claimed = 0;
    drop.created_at = Clock::get()?.unix_timestamp;
    drop.bump = ctx.bumps.drop;
    drop.emoji = args.emoji;
    drop.color = args.color;
    drop.hint = args.hint;
    drop.reward_message = args.reward_message;

    // Fund the drop: the prize pool sits in the drop account on top of its rent.
    let cpi_accounts = anchor_lang::system_program::Transfer {
        from: ctx.accounts.creator.to_account_info(),
        to: ctx.accounts.drop.to_account_info(),
    };
    let cpi_ctx = CpiContext::new(anchor_lang::system_program::ID, cpi_accounts);
    anchor_lang::system_program::transfer(cpi_ctx, total)?;

    msg!("Drop {} created with {} lamports", ctx.accounts.drop.id, total);
    Ok(())
}
