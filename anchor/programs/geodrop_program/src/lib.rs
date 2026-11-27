pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("5K7BZufF5rMBwrjM33UQ81KTrv9MD4nbxac7wzMJpuvQ");

#[program]
pub mod geodrop_program {
    use super::*;

    #[allow(clippy::too_many_arguments)]
    pub fn create_drop(
        ctx: Context<CreateDrop>,
        id: u64,
        title: String,
        lat_e6: i32,
        lng_e6: i32,
        radius_m: u16,
        amount_per_claim: u64,
        max_claims: u16,
    ) -> Result<()> {
        instructions::create_drop::handle_create_drop(
            ctx, id, title, lat_e6, lng_e6, radius_m, amount_per_claim, max_claims,
        )
    }

    pub fn claim_drop(
        ctx: Context<ClaimDrop>,
        lat_e6: i32,
        lng_e6: i32,
        photo_hash: [u8; 32],
    ) -> Result<()> {
        instructions::claim_drop::handle_claim_drop(ctx, lat_e6, lng_e6, photo_hash)
    }

    pub fn close_drop(ctx: Context<CloseDrop>) -> Result<()> {
        instructions::close_drop::handle_close_drop(ctx)
    }
}
