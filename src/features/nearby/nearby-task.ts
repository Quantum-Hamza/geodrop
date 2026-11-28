import * as Location from 'expo-location'
import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'

import { nearbyStore } from '@/features/nearby/nearby-store'

export const NEARBY_TASK = 'geodrop-nearby-geofence'
export const NEARBY_CHANNEL = 'nearby-drops'

type GeofenceEvent = { eventType: Location.GeofencingEventType; region: Location.LocationRegion }

/**
 * Runs when Android reports that you entered a drop's geofence, including while Geodrop is
 * closed. Must be defined at module scope, so app/_layout.tsx imports this file first.
 */
TaskManager.defineTask<GeofenceEvent>(NEARBY_TASK, async ({ data, error }) => {
  if (error || !data || data.eventType !== Location.GeofencingEventType.Enter) return
  const address = data.region.identifier
  if (!address || !nearbyStore.isEnabled() || nearbyStore.wasNotified(address)) return

  const meta = nearbyStore.getMeta(address)
  nearbyStore.markNotified(address)
  await notifyNearby(address, meta?.emoji ?? '📍', meta?.title ?? 'A drop', meta?.sol)
})

export async function notifyNearby(address: string, emoji: string, title: string, sol?: number) {
  await Notifications.scheduleNotificationAsync({
    content: {
      body: `${sol ? `${sol} SOL is waiting. ` : ''}Open Geodrop to find it.`,
      data: { url: `/radar/${address}` },
      title: `${emoji} ${title} is nearby`,
    },
    trigger: { channelId: NEARBY_CHANNEL },
  })
}
