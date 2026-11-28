use anchor_lang::prelude::*;

#[error_code]
pub enum GeodropError {
    #[msg("Title is too long")]
    TitleTooLong,
    #[msg("Coordinates are out of range")]
    InvalidCoordinates,
    #[msg("Radius must be between 10 and 1000 meters")]
    InvalidRadius,
    #[msg("Claims must be between 1 and 1000")]
    InvalidMaxClaims,
    #[msg("Amount per claim must be greater than zero")]
    InvalidAmount,
    #[msg("Math overflow")]
    Overflow,
    #[msg("This drop has no claims left")]
    DropEmpty,
    #[msg("You are too far from the drop")]
    TooFar,
    #[msg("Emoji is too long")]
    EmojiTooLong,
    #[msg("Hint is too long")]
    HintTooLong,
    #[msg("Reward message is too long")]
    MessageTooLong,
    #[msg("Unknown color")]
    InvalidColor,
}
