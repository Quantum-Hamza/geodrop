// Mirrors anchor/programs/geodrop_program/src/instructions/geo.rs so the app's
// "in range" check agrees with what the program will enforce.

const METERS_PER_DEGREE = 111_320
const DEG_TO_RAD = Math.PI / 180

export type LatLng = { latitude: number; longitude: number }

export function toE6(deg: number) {
  return Math.round(deg * 1e6)
}

export function fromE6(e6: number) {
  return e6 / 1e6
}

export function distanceMeters(a: LatLng, b: LatLng) {
  const dlat = b.latitude - a.latitude
  const dlng = b.longitude - a.longitude
  const cosLat = Math.max(0, Math.cos(((a.latitude + b.latitude) / 2) * DEG_TO_RAD))
  const dy = dlat * METERS_PER_DEGREE
  const dx = dlng * METERS_PER_DEGREE * cosLat
  return Math.sqrt(dx * dx + dy * dy)
}

/** Compass bearing from a to b in degrees (0 = north, clockwise). */
export function bearingDegrees(a: LatLng, b: LatLng) {
  const dy = b.latitude - a.latitude
  const dx = (b.longitude - a.longitude) * Math.cos(((a.latitude + b.latitude) / 2) * DEG_TO_RAD)
  return (Math.atan2(dx, dy) / DEG_TO_RAD + 360) % 360
}

export function formatDistance(m: number) {
  if (m < 1000) return `${Math.round(m)} m`
  return `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} km`
}
