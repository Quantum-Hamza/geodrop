//! Distance math without trig syscalls: equirectangular approximation with a
//! Taylor-series cosine. Accurate to well under a meter at drop-sized ranges.

const METERS_PER_DEGREE: f64 = 111_320.0;
const DEG_TO_RAD: f64 = core::f64::consts::PI / 180.0;

fn cos_taylor(x: f64) -> f64 {
    let x2 = x * x;
    // 1 - x²/2! + x⁴/4! - x⁶/6! + x⁸/8! - x¹⁰/10!
    1.0 - x2 / 2.0 * (1.0 - x2 / 12.0 * (1.0 - x2 / 30.0 * (1.0 - x2 / 56.0 * (1.0 - x2 / 90.0))))
}

/// Approximate ground distance in meters between two micro-degree points.
pub fn distance_m(lat1_e6: i32, lng1_e6: i32, lat2_e6: i32, lng2_e6: i32) -> f64 {
    let lat1 = lat1_e6 as f64 / 1e6;
    let lat2 = lat2_e6 as f64 / 1e6;
    let dlat = lat2 - lat1;
    let dlng = (lng2_e6 as f64 - lng1_e6 as f64) / 1e6;
    let mean_lat_rad = (lat1 + lat2) / 2.0 * DEG_TO_RAD;
    let cos_lat = cos_taylor(mean_lat_rad).max(0.0);

    let dy = dlat * METERS_PER_DEGREE;
    let dx = dlng * METERS_PER_DEGREE * cos_lat;
    sqrt(dx * dx + dy * dy)
}

/// Newton's method square root (no libm on SBF).
fn sqrt(v: f64) -> f64 {
    if v <= 0.0 {
        return 0.0;
    }
    let mut x = if v > 1.0 { v / 2.0 } else { 1.0 };
    for _ in 0..40 {
        let next = 0.5 * (x + v / x);
        if (next - x).abs() < 1e-6 {
            return next;
        }
        x = next;
    }
    x
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn same_point_is_zero() {
        assert!(distance_m(40_416_775, -3_703_790, 40_416_775, -3_703_790) < 0.001);
    }

    #[test]
    fn about_fifty_meters_north() {
        // 0.00045 deg latitude ≈ 50.1 m
        let d = distance_m(40_416_775, -3_703_790, 40_417_225, -3_703_790);
        assert!((d - 50.09).abs() < 0.5, "got {d}");
    }

    #[test]
    fn east_west_shrinks_with_latitude() {
        // 0.001 deg longitude at 40.4° N ≈ 84.8 m
        let d = distance_m(40_416_775, -3_703_790, 40_416_775, -3_702_790);
        assert!((d - 84.8).abs() < 1.0, "got {d}");
    }
}
