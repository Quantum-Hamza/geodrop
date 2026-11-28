import * as Location from 'expo-location'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { useEffect } from 'react'
import { Linking } from 'react-native'

import { fromE6, distanceMeters, type LatLng } from '@/features/drops/data-access/geo'
import type { DropWithAddress } from '@/features/drops/data-access/use-drops'
import { dropEmoji } from '@/features/drops/ui/drop-theme'
import { nearbyStore } from '@/features/nearby/nearby-store'
import { NEARBY_CHANNEL, NEARBY_TASK, notifyNearby } from '@/features/nearby/nearby-task'

// Android allows 100 geofences per app; watching the closest few keeps it light.
const MAX_WATCHED = 20
// Only watch drops you could plausibly walk to.
const WATCH_WITHIN_M = 20_000
// Alert a little before you reach the claim zone. Android geofences are unreliable below ~100 m.
const MIN_ALERT_RADIUS_M = 150

/** Notification channel and foreground display. Call once at startup. */
export async function setupNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  })
  await Notifications.setNotificationChannelAsync(NEARBY_CHANNEL, {
    importance: AndroidImportance.HIGH,
    lightColor: '#5EEAD4',
    name: 'Nearby drops',
    vibrationPattern: [0, 200, 120, 200],
  })
}

export type EnableResult = { ok: true } | { ok: false; reason: string; openSettings?: boolean }

/**
 * Opt in: notifications, then location "while using", then "allow all the time".
 * Android only grants background location from the system settings screen, which this opens.
 */
export async function enableNearbyAlerts(): Promise<EnableResult> {
  const notif = await Notifications.requestPermissionsAsync()
  if (!notif.granted) {
    return { ok: false, openSettings: !notif.canAskAgain, reason: 'Notifications are turned off for Geodrop.' }
  }
  const fg = await Location.requestForegroundPermissionsAsync()
  if (!fg.granted) return { ok: false, openSettings: !fg.canAskAgain, reason: 'Location access is needed.' }

  const bg = await Location.requestBackgroundPermissionsAsync()
  if (!bg.granted) {
    return {
      ok: false,
      openSettings: true,
      reason: 'To alert you while Geodrop is closed, set Location to "Allow all the time" for Geodrop.',
    }
  }
  nearbyStore.setEnabled(true)
  return { ok: true }
}

export async function disableNearbyAlerts() {
  nearbyStore.setEnabled(false)
  lastSignature = ''
  if (await Location.hasStartedGeofencingAsync(NEARBY_TASK).catch(() => false)) {
    await Location.stopGeofencingAsync(NEARBY_TASK)
  }
}

export function openAppSettings() {
  void Linking.openSettings()
}

export async function sendTestAlert() {
  await notifyNearby('test', '🎁', 'Coffee on me', 0.01)
}

let lastSignature = ''

/** Point the OS geofences at the closest live drops you haven't hidden or claimed yourself. */
export async function syncGeofences(drops: DropWithAddress[], me: LatLng, skip: Set<string>) {
  if (!nearbyStore.isEnabled()) return
  const bg = await Location.getBackgroundPermissionsAsync()
  if (!bg.granted) return

  const watched = drops
    .filter((d) => d.claimed < d.maxClaims && !skip.has(d.address))
    .map((d) => {
      const at = { latitude: fromE6(d.latE6), longitude: fromE6(d.lngE6) }
      return { at, d, distance: distanceMeters(me, at) }
    })
    .filter((x) => x.distance <= WATCH_WITHIN_M)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_WATCHED)

  const signature = watched.map((x) => x.d.address).join(',')
  if (signature === lastSignature) return
  lastSignature = signature

  nearbyStore.setMeta(
    Object.fromEntries(
      watched.map(({ d }) => [
        d.address,
        { emoji: dropEmoji(d.emoji), sol: Number(d.amountPerClaim) / 1e9, title: d.title || 'A drop' },
      ]),
    ),
  )

  if (watched.length === 0) {
    if (await Location.hasStartedGeofencingAsync(NEARBY_TASK).catch(() => false)) {
      await Location.stopGeofencingAsync(NEARBY_TASK)
    }
    return
  }
  await Location.startGeofencingAsync(
    NEARBY_TASK,
    watched.map(({ at, d }) => ({
      identifier: d.address,
      latitude: at.latitude,
      longitude: at.longitude,
      notifyOnEnter: true,
      notifyOnExit: false,
      radius: Math.max(MIN_ALERT_RADIUS_M, d.radiusM * 2),
    })),
  )
}

/** Keeps geofences in sync while the radar is open and drops or your position change. */
export function useNearbySync(drops: DropWithAddress[] | undefined, me: LatLng | null, skip: Set<string>) {
  // Re-sync on meaningful moves only (~500 m buckets), not on every GPS tick.
  const bucket = me ? `${Math.round(me.latitude * 200)}:${Math.round(me.longitude * 200)}` : ''
  const ids = drops?.map((d) => `${d.address}:${d.claimed}`).join(',') ?? ''
  const skipKey = [...skip].join(',')
  useEffect(() => {
    if (!drops || !me) return
    syncGeofences(drops, me, skip).catch(() => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the compact strings above
  }, [bucket, ids, skipKey])
}
