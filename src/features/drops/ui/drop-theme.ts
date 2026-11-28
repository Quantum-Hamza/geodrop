// Geodrop's visual identity: a night-time treasure hunt. Deep forest greens with gold.

export const G = {
  bg: '#04120D',
  surface: '#0A1F17',
  surfaceHigh: '#11301F',
  border: '#1C4532',
  text: '#ECFDF5',
  textMuted: '#86A898',
  gold: '#FACC15',
  goldDeep: '#CA8A04',
  green: '#4ADE80',
  danger: '#F87171',
} as const

/** Drop color themes. The index is what the program stores in `Drop.color` (0..7). */
export const DROP_COLORS = [
  { main: '#34D399', name: 'Emerald', soft: '#064E3B' },
  { main: '#FACC15', name: 'Gold', soft: '#422006' },
  { main: '#F87171', name: 'Ruby', soft: '#450A0A' },
  { main: '#60A5FA', name: 'Sapphire', soft: '#172554' },
  { main: '#C084FC', name: 'Amethyst', soft: '#3B0764' },
  { main: '#FB923C', name: 'Ember', soft: '#431407' },
  { main: '#2DD4BF', name: 'Lagoon', soft: '#042F2E' },
  { main: '#F472B6', name: 'Blossom', soft: '#500724' },
] as const

export function dropColor(index: number) {
  return DROP_COLORS[index] ?? DROP_COLORS[0]
}

export const DROP_EMOJIS = [
  '🎁', '💎', '☕', '🍕', '🍦', '🍺', '🎸', '🎨',
  '📚', '🌳', '🏖️', '⛰️', '🏛️', '🎉', '🔥', '⭐',
  '👻', '🐉', '🦄', '🍀', '🚀', '🎯', '💌', '🗝️',
] as const

export const DEFAULT_EMOJI = '🎁'

export function dropEmoji(emoji: string) {
  return emoji.trim() || DEFAULT_EMOJI
}

/** Byte length as the program measures it (UTF-8). */
export function utf8Length(s: string) {
  return new TextEncoder().encode(s).length
}

/** Compass point for a bearing, e.g. 45 → "NE". */
export function compassPoint(bearing: number) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return points[Math.round(bearing / 45) % 8]
}
