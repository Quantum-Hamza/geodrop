import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useEffect, useMemo, useRef } from 'react'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'

import { formatDistance } from '@/features/drops/data-access/geo'
import { useDrops, useMyClaims } from '@/features/drops/data-access/use-drops'
import { useLocation } from '@/features/drops/data-access/use-location'
import { compassPoint, dropColor, dropEmoji, F, G } from '@/features/drops/ui/drop-theme'
import { PrimaryButton } from '@/features/drops/ui/drops-ui-button'
import { DropsUiCard, DropsUiRadar, type RadarDrop, withGeometry } from '@/features/drops/ui/drops-ui-radar'
import { useNearbySync } from '@/features/nearby/nearby-alerts'

export function DropsFeatureRadar() {
  const router = useRouter()
  const location = useLocation()
  const drops = useDrops()

  const wallet = useMobileWallet()
  const myClaims = useMyClaims(wallet.account?.address)
  const me = location.status === 'ready' ? location.coords : null
  // Don't alert about drops you hid or already claimed.
  const skip = useMemo(() => {
    const mine = (drops.data ?? []).filter((d) => d.creator === wallet.account?.address).map((d) => d.address as string)
    return new Set([...mine, ...(myClaims.data ?? []).map((c) => c.drop as string)])
  }, [drops.data, myClaims.data, wallet.account?.address])
  useNearbySync(drops.data, me, skip)
  const withGeo = useMemo(() => (me && drops.data ? withGeometry(drops.data, me) : []), [drops.data, me])
  const live = withGeo.filter((d) => !d.empty)
  const nearest = live[0]

  // A gentle buzz once when a claimable drop comes into range.
  const buzzed = useRef(new Set<string>())
  useEffect(() => {
    for (const d of live) {
      if (d.inRange && !buzzed.current.has(d.address)) {
        buzzed.current.add(d.address)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
      }
    }
  }, [live])

  if (location.status === 'denied') {
    return (
      <Centered>
        <Ionicons color={G.textMuted} name="location-outline" size={40} />
        <Text style={{ color: G.text, fontSize: 20, fontFamily: F.display, textAlign: 'center' }}>Location is off</Text>
        <Text style={{ fontFamily: F.regular, color: G.textMuted, lineHeight: 20, textAlign: 'center' }}>
          Drops are tied to real places, so Geodrop needs your location to show the ones around you. It is only used
          while the app is open.
        </Text>
        <PrimaryButton label="Open settings" onPress={() => Linking.openSettings()} />
      </Centered>
    )
  }

  if (location.status !== 'ready') {
    return (
      <Centered>
        <ActivityIndicator color={G.accent} />
        <Text style={{ fontFamily: F.regular, color: G.textMuted }}>
          {location.status === 'error' ? location.message : 'Finding your location…'}
        </Text>
      </Centered>
    )
  }

  const open = (address: string) => router.push({ params: { address }, pathname: '/radar/[address]' })

  return (
    <ScrollView
      contentContainerStyle={{ gap: 20, paddingBottom: 40, paddingHorizontal: 16, paddingTop: 4 }}
      refreshControl={
        <RefreshControl colors={[G.accent]} onRefresh={() => void drops.refetch()} refreshing={drops.isRefetching} />
      }
      style={{ backgroundColor: G.bg, flex: 1 }}
    >
      <DropsUiRadar drops={withGeo} heading={location.heading} onSelect={(d) => open(d.address)} />

      {nearest ? (
        <Animated.View entering={FadeIn.duration(400)}>
          <Nearest drop={nearest} onPress={() => open(nearest.address)} />
        </Animated.View>
      ) : null}

      <PrimaryButton icon="add" label="Hide a drop here" onPress={() => router.push('/radar/create')} />

      <View style={{ gap: 10 }}>
        <View style={{ alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: G.text, fontSize: 18, fontFamily: F.semibold }}>Drops</Text>
          <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 13 }}>
            {live.length} active{withGeo.length > live.length ? ` · ${withGeo.length - live.length} claimed` : ''}
          </Text>
        </View>
        {drops.isLoading ? <ActivityIndicator color={G.accent} /> : null}
        {drops.error ? (
          <Text style={{ fontFamily: F.regular, color: G.danger }}>Could not load drops. Pull down to retry.</Text>
        ) : null}
        {drops.data && withGeo.length === 0 ? (
          <View style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
            <Text style={{ color: G.text, fontFamily: F.semibold }}>No drops around here yet</Text>
            <Text style={{ fontFamily: F.regular, color: G.textMuted, textAlign: 'center' }}>
              Hide the first one for someone to find.
            </Text>
          </View>
        ) : null}
        {withGeo.slice(0, 40).map((d, i) => (
          <Animated.View entering={FadeInDown.delay(Math.min(i, 8) * 50).duration(320)} key={d.address}>
            <DropsUiCard drop={d} onPress={() => open(d.address)} />
          </Animated.View>
        ))}
      </View>
      <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 11, textAlign: 'center' }}>
        GPS accuracy ±{Math.round(location.coords.accuracy ?? 0)} m
      </Text>
    </ScrollView>
  )
}

function Nearest({ drop, onPress }: { drop: RadarDrop; onPress(): void }) {
  const color = dropColor(drop.color)
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? G.surfaceHigh : G.surface,
        borderColor: drop.inRange ? G.accent : G.border,
        borderRadius: 18,
        borderWidth: 1,
        gap: 12,
        padding: 16,
      })}
    >
      <Text style={{ color: drop.inRange ? G.accent : G.textMuted, fontSize: 13, fontFamily: F.medium }}>
        {drop.inRange ? 'You are at a drop' : 'Nearest drop'}
      </Text>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: color.soft,
            borderRadius: 14,
            height: 52,
            justifyContent: 'center',
            width: 52,
          }}
        >
          <Text style={{ fontFamily: F.regular, fontSize: 26 }}>{dropEmoji(drop.emoji)}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ color: G.text, fontSize: 17, fontFamily: F.semibold }}>
            {drop.title || 'Untitled drop'}
          </Text>
          <Text style={{ fontFamily: F.regular, color: G.textMuted }}>
            {Number(drop.amountPerClaim) / 1e9} SOL per person
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: drop.inRange ? G.accent : G.text, fontSize: 18, fontFamily: F.semibold }}>
            {drop.inRange ? 'Here' : formatDistance(drop.distance)}
          </Text>
          {!drop.inRange ? (
            <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 13 }}>
              {compassPoint(drop.bearing)}
            </Text>
          ) : null}
        </View>
      </View>
      {drop.hint ? (
        <Text numberOfLines={2} style={{ fontFamily: F.regular, color: G.textMuted, lineHeight: 20 }}>
          Hint: {drop.hint}
        </Text>
      ) : null}
    </Pressable>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{ alignItems: 'center', backgroundColor: G.bg, flex: 1, gap: 14, justifyContent: 'center', padding: 32 }}
    >
      {children}
    </View>
  )
}
