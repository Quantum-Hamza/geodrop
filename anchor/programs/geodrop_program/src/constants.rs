pub const DROP_SEED: &[u8] = b"drop";
pub const CLAIM_SEED: &[u8] = b"claim";

/// Max bytes for a drop title.
pub const MAX_TITLE_LEN: usize = 32;
/// Max bytes for the drop's emoji (multi-codepoint emoji can be long).
pub const MAX_EMOJI_LEN: usize = 16;
/// Max bytes for the public hint shown before claiming.
pub const MAX_HINT_LEN: usize = 100;
/// Max bytes for the message revealed in-app after claiming (still public on-chain).
pub const MAX_MESSAGE_LEN: usize = 140;
/// Number of color themes the app knows about.
pub const COLOR_COUNT: u8 = 8;
/// Claim radius bounds, in meters.
pub const MIN_RADIUS_M: u16 = 10;
pub const MAX_RADIUS_M: u16 = 1_000;
pub const MAX_CLAIMS: u16 = 1_000;

/// Coordinates are stored as micro-degrees (degrees * 1e6).
pub const MAX_LAT_E6: i32 = 90_000_000;
pub const MAX_LNG_E6: i32 = 180_000_000;
