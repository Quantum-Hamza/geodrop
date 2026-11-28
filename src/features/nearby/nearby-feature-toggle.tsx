import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native'

import { F, G } from '@/features/drops/ui/drop-theme'
import {
  disableNearbyAlerts,
  enableNearbyAlerts,
  openAppSettings,
  sendTestAlert,
} from '@/features/nearby/nearby-alerts'
import { nearbyStore } from '@/features/nearby/nearby-store'

/** Profile card: opt in to "a drop is nearby" alerts that work while the app is closed. */
export function NearbyFeatureToggle() {
  const [enabled, setEnabled] = useState(nearbyStore.isEnabled())
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<{ reason: string; openSettings?: boolean } | null>(null)

  async function toggle(next: boolean) {
    setBusy(true)
    setProblem(null)
    try {
      if (next) {
        const result = await enableNearbyAlerts()
        if (result.ok) setEnabled(true)
        else setProblem(result)
      } else {
        await disableNearbyAlerts()
        setEnabled(false)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <View
      style={{
        backgroundColor: G.surface,
        borderColor: G.border,
        borderRadius: 16,
        borderWidth: 1,
        gap: 12,
        padding: 16,
      }}
    >
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <Ionicons color={enabled ? G.accent : G.textMuted} name="notifications-outline" size={20} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: G.text, fontFamily: F.semibold, fontSize: 15 }}>Nearby alerts</Text>
          <Text style={{ color: G.textMuted, fontFamily: F.regular, fontSize: 12, lineHeight: 17 }}>
            Get a notification when you walk near a drop, even with Geodrop closed.
          </Text>
        </View>
        {busy ? (
          <ActivityIndicator color={G.accent} />
        ) : (
          <Switch
            accessibilityLabel="Nearby alerts"
            onValueChange={(v) => void toggle(v)}
            thumbColor={enabled ? G.accent : '#9CA3AF'}
            trackColor={{ false: G.surfaceHigh, true: '#1F5F55' }}
            value={enabled}
          />
        )}
      </View>

      {problem ? (
        <View style={{ backgroundColor: G.surfaceHigh, borderRadius: 12, gap: 8, padding: 12 }}>
          <Text style={{ color: G.text, fontFamily: F.regular, fontSize: 13, lineHeight: 19 }}>{problem.reason}</Text>
          {problem.openSettings ? (
            <Pressable onPress={openAppSettings}>
              <Text style={{ color: G.accent, fontFamily: F.semibold, fontSize: 13 }}>Open Geodrop settings</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {enabled ? (
        <View style={{ borderTopColor: G.border, borderTopWidth: 1, gap: 8, paddingTop: 12 }}>
          <Text style={{ color: G.textMuted, fontFamily: F.regular, fontSize: 12, lineHeight: 17 }}>
            Android watches the closest drops for you, so this barely uses battery. Your location stays on your phone;
            nothing is sent anywhere.
          </Text>
          <Pressable onPress={() => void sendTestAlert()} style={{ alignSelf: 'flex-start' }}>
            <Text style={{ color: G.accent, fontFamily: F.semibold, fontSize: 13 }}>Send a test alert</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}
