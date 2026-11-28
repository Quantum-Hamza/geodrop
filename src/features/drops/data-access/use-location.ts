import * as Location from 'expo-location'
import { useEffect, useState } from 'react'

import { distanceMeters } from '@/features/drops/data-access/geo'

export type LocationState =
  | { status: 'loading' }
  | { status: 'denied' }
  | { status: 'error'; message: string }
  | { status: 'ready'; coords: Location.LocationObjectCoords; heading: number | null }

// Compass: blend factor per reading, and the smallest change worth a re-render.
const HEADING_SMOOTHING = 0.35
const MIN_HEADING_CHANGE = 2

/**
 * Live GPS position plus a smoothed compass heading while mounted.
 *
 * GPS wobbles by a few meters even when you stand still. Instead of discarding small changes
 * (which made the position feel laggy), each new fix is eased toward in proportion to how far
 * it moved relative to its accuracy: wobble barely moves the dot, real walking moves it at once.
 */
export function useLocation(): LocationState {
  const [state, setState] = useState<LocationState>({ status: 'loading' })

  useEffect(() => {
    let positionSub: Location.LocationSubscription | undefined
    let headingSub: Location.LocationSubscription | undefined
    let last: Location.LocationObjectCoords | undefined
    let smoothHeading: number | null = null
    let shownHeading: number | null = null
    let cancelled = false

    const publish = (coords: Location.LocationObjectCoords) => {
      last = coords
      if (!cancelled) setState({ coords, heading: shownHeading, status: 'ready' })
    }

    const onFix = (coords: Location.LocationObjectCoords) => {
      if (!last) return publish(coords)
      const moved = distanceMeters(last, coords)
      const accuracy = Math.max(3, coords.accuracy ?? 10)
      // 0 when the move is well inside the error circle, 1 once it clearly exceeds it.
      const t = Math.min(1, Math.max(0.15, (moved - accuracy * 0.3) / accuracy))
      if (moved < 0.5) return
      publish({
        ...coords,
        latitude: last.latitude + (coords.latitude - last.latitude) * t,
        longitude: last.longitude + (coords.longitude - last.longitude) * t,
      })
    }

    ;(async () => {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (cancelled) return
      if (status !== 'granted') {
        setState({ status: 'denied' })
        return
      }
      // Show something immediately, then refine.
      const known = await Location.getLastKnownPositionAsync({ maxAge: 60_000 }).catch(() => null)
      if (known && !cancelled && !last) publish(known.coords)

      positionSub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 0, timeInterval: 1000 },
        ({ coords }) => onFix(coords),
      )
      try {
        headingSub = await Location.watchHeadingAsync((h) => {
          const raw = h.trueHeading >= 0 ? h.trueHeading : h.magHeading
          if (!Number.isFinite(raw) || raw < 0) return
          smoothHeading = smoothHeading === null ? raw : blendAngle(smoothHeading, raw, HEADING_SMOOTHING)
          if (shownHeading !== null && angleDiff(shownHeading, smoothHeading) < MIN_HEADING_CHANGE) return
          shownHeading = Math.round(smoothHeading)
          if (!cancelled) setState((s) => (s.status === 'ready' ? { ...s, heading: shownHeading } : s))
        })
      } catch {
        // No compass (e.g. emulator): the radar just stays north-up.
      }
    })().catch((e: unknown) => {
      if (!cancelled) setState({ message: e instanceof Error ? e.message : String(e), status: 'error' })
    })

    return () => {
      cancelled = true
      positionSub?.remove()
      headingSub?.remove()
    }
  }, [])

  return state
}

/** Shortest angular distance between two compass headings, 0–180. */
function angleDiff(a: number, b: number) {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

/** Move `from` toward `to` by `t`, taking the short way around 0/360. */
function blendAngle(from: number, to: number, t: number) {
  const delta = ((to - from + 540) % 360) - 180
  return (from + delta * t + 360) % 360
}
