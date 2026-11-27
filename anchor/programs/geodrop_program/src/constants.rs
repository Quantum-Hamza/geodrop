pub const DROP_SEED: &[u8] = b"drop";
pub const CLAIM_SEED: &[u8] = b"claim";

/// Max bytes for a drop title.
pub const MAX_TITLE_LEN: usize = 32;
/// Claim radius bounds, in meters.
pub const MIN_RADIUS_M: u16 = 10;
pub const MAX_RADIUS_M: u16 = 1_000;
pub const MAX_CLAIMS: u16 = 1_000;

/// Coordinates are stored as micro-degrees (degrees * 1e6).
pub const MAX_LAT_E6: i32 = 90_000_000;
pub const MAX_LNG_E6: i32 = 180_000_000;
