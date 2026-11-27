import * as Location from 'expo-location'
import { useEffect, useState } from 'react'

export type LocationState =
  | { status: 'loading' }
  | { status: 'denied' }
  | { status: 'error'; message: string }
  | { status: 'ready'; coords: Location.LocationObjectCoords; heading: number | null }

/** Live GPS position plus compass heading while the screen is mounted. */
export function useLocation(): LocationState {
  const [state, setState] = useState<LocationState>({ status: 'loading' })

  useEffect(() => {
    let positionSub: Location.LocationSubscription | undefined
    let headingSub: Location.LocationSubscription | undefined
    let heading: number | null = null
    let cancelled = false

    ;(async () => {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (cancelled) return
      if (status !== 'granted') {
        setState({ status: 'denied' })
        return
      }
      positionSub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 2, timeInterval: 2000 },
        (loc) => setState({ status: 'ready', coords: loc.coords, heading }),
      )
      try {
        headingSub = await Location.watchHeadingAsync((h) => {
          heading = h.trueHeading >= 0 ? h.trueHeading : h.magHeading
          setState((s) => (s.status === 'ready' ? { ...s, heading } : s))
        })
      } catch {
        // No compass (e.g. emulator) — the radar just stays north-up.
      }
    })().catch((e: unknown) => {
      if (!cancelled) setState({ status: 'error', message: e instanceof Error ? e.message : String(e) })
    })

    return () => {
      cancelled = true
      positionSub?.remove()
      headingSub?.remove()
    }
  }, [])

  return state
}
