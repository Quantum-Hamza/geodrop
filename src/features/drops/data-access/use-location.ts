import * as Location from 'expo-location'
import { useEffect, useState } from 'react'

import { distanceMeters } from '@/features/drops/data-access/geo'

export type LocationState =
  | { status: 'loading' }
  | { status: 'denied' }
  | { status: 'error'; message: string }
  | { status: 'ready'; coords: Location.LocationObjectCoords; heading: number | null }

// Ignore GPS wobble: only accept a new fix if we moved more than this, or half the
// reported accuracy, whichever is larger.
const MIN_MOVE_M = 3
// Compass smoothing: blend factor per reading, and the smallest change worth a re-render.
const HEADING_SMOOTHING = 0.2
const MIN_HEADING_CHANGE = 3

/** Live, de-jittered GPS position plus a smoothed compass heading while mounted. */
export function useLocation(): LocationState {
  const [state, setState] = useState<LocationState>({ status: 'loading' })

  useEffect(() => {
    let positionSub: Location.LocationSubscription | undefined
    let headingSub: Location.LocationSubscription | undefined
    let lastCoords: Location.LocationObjectCoords | undefined
    let smoothHeading: number | null = null
    let shownHeading: number | null = null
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
        ({ coords }) => {
          if (lastCoords) {
            const moved = distanceMeters(lastCoords, coords)
            const better = (coords.accuracy ?? Infinity) < (lastCoords.accuracy ?? Infinity) * 0.7
            const threshold = Math.max(MIN_MOVE_M, (coords.accuracy ?? 0) / 2)
            if (moved < threshold && !better) return
          }
          lastCoords = coords
          setState({ status: 'ready', coords, heading: shownHeading })
        },
      )
      try {
        headingSub = await Location.watchHeadingAsync((h) => {
          const raw = h.trueHeading >= 0 ? h.trueHeading : h.magHeading
          smoothHeading = smoothHeading === null ? raw : blendAngle(smoothHeading, raw, HEADING_SMOOTHING)
          if (shownHeading !== null && angleDiff(shownHeading, smoothHeading) < MIN_HEADING_CHANGE) return
          shownHeading = Math.round(smoothHeading)
          setState((s) => (s.status === 'ready' ? { ...s, heading: shownHeading } : s))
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
