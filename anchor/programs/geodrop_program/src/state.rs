use anchor_lang::prelude::*;

use crate::constants::MAX_TITLE_LEN;

/// A pot of SOL locked to a place on the map.
/// Seeds: ["drop", creator, id (u64 LE)]
#[account]
#[derive(InitSpace)]
pub struct Drop {
    pub creator: Pubkey,
    pub id: u64,
    #[max_len(MAX_TITLE_LEN)]
    pub title: String,
    pub lat_e6: i32,
    pub lng_e6: i32,
    pub radius_m: u16,
    pub amount_per_claim: u64,
    pub max_claims: u16,
    pub claimed: u16,
    pub created_at: i64,
    pub bump: u8,
}

/// Proof that a wallet claimed a drop. Its existence blocks a second claim.
/// Seeds: ["claim", drop, claimer]
#[account]
#[derive(InitSpace)]
pub struct Claim {
    pub drop: Pubkey,
    pub claimer: Pubkey,
    /// SHA-256 of the proof photo taken at the spot.
    pub photo_hash: [u8; 32],
    pub lat_e6: i32,
    pub lng_e6: i32,
    pub distance_m: u32,
    pub claimed_at: i64,
    pub bump: u8,
}
