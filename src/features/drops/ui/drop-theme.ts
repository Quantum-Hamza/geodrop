// Geodrop's visual identity: calm, dark and trustworthy. Near-black neutrals, one mint accent.

export const G = {
  bg: '#0B0D10',
  surface: '#14171C',
  surfaceHigh: '#1B1F26',
  border: '#23272F',
  text: '#F3F4F6',
  textMuted: '#8B93A1',
  accent: '#5EEAD4',
  onAccent: '#04201C',
  danger: '#F87171',
  dangerSoft: '#2A1416',
} as const

/** Type: Inter for text, Space Grotesk for titles and numbers. Loaded in app/_layout.tsx. */
export const F = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'SpaceGrotesk_600SemiBold',
  displayBold: 'SpaceGrotesk_700Bold',
} as const

/** Drop color themes. The index is what the program stores in `Drop.color` (0..7). */
export const DROP_COLORS = [
  { main: '#34D399', name: 'Emerald', soft: '#10261F' },
  { main: '#FBBF24', name: 'Amber', soft: '#2A2312' },
  { main: '#F87171', name: 'Ruby', soft: '#2B1617' },
  { main: '#60A5FA', name: 'Sapphire', soft: '#131E2E' },
  { main: '#C084FC', name: 'Amethyst', soft: '#221832' },
  { main: '#FB923C', name: 'Ember', soft: '#2B1C12' },
  { main: '#2DD4BF', name: 'Lagoon', soft: '#0F2624' },
  { main: '#F472B6', name: 'Blossom', soft: '#2B1424' },
] as const

export function dropColor(index: number) {
  return DROP_COLORS[index] ?? DROP_COLORS[0]
}

export const DROP_EMOJIS = [
  '🎁',
  '💎',
  '☕',
  '🍕',
  '🍦',
  '🍺',
  '🎸',
  '🎨',
  '📚',
  '🌳',
  '🏖️',
  '⛰️',
  '🏛️',
  '🎉',
  '🔥',
  '⭐',
  '👻',
  '🐉',
  '🦄',
  '🍀',
  '🚀',
  '🎯',
  '💌',
  '🗝️',
] as const

export const DEFAULT_EMOJI = '🎁'

export function dropEmoji(emoji: string) {
  return emoji.trim() || DEFAULT_EMOJI
}

/** Byte length as the program measures it (UTF-8). */
export function utf8Length(s: string) {
  return new TextEncoder().encode(s).length
}

/**
 * Short, human-friendly drop ID: the first 6 characters of the drop's on-chain address.
 * The address is a PDA of (creator, unique id), so a copycat drop can never share it.
 */
export function dropCode(address: string) {
  return `#${address.slice(0, 6)}`
}

/** Compass point for a bearing, e.g. 45 → "NE". */
export function compassPoint(bearing: number) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return points[Math.round(bearing / 45) % 8]
}
