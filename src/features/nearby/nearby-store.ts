import { createMMKV } from 'react-native-mmkv'

/**
 * Local, on-device state for nearby alerts. Read by the background geofence task, which runs
 * without the React tree, so it lives in MMKV rather than React state.
 */
const storage = createMMKV({ id: 'geodrop-nearby' })

const ENABLED = 'enabled'
const META = 'meta'
const NOTIFIED = 'notified'

export type NearbyDropMeta = { emoji: string; sol: number; title: string }

export const nearbyStore = {
  isEnabled: () => storage.getBoolean(ENABLED) ?? false,
  setEnabled: (v: boolean) => storage.set(ENABLED, v),

  /** Title/emoji/amount for each watched drop, so the task can write a useful notification. */
  getMeta: (address: string): NearbyDropMeta | undefined => readJson<Record<string, NearbyDropMeta>>(META)?.[address],
  setMeta: (meta: Record<string, NearbyDropMeta>) => storage.set(META, JSON.stringify(meta)),

  /** Each drop alerts at most once, so walking around a drop doesn't spam you. */
  wasNotified: (address: string) => (readJson<string[]>(NOTIFIED) ?? []).includes(address),
  markNotified: (address: string) => {
    const list = readJson<string[]>(NOTIFIED) ?? []
    if (!list.includes(address)) storage.set(NOTIFIED, JSON.stringify([...list.slice(-199), address]))
  },
}

function readJson<T>(key: string): T | undefined {
  const raw = storage.getString(key)
  if (!raw) return undefined
  try {
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}
