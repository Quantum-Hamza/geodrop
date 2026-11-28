import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { useEffect, useMemo, useRef } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'

import { formatDistance } from '@/features/drops/data-access/geo'
import { useDrops } from '@/features/drops/data-access/use-drops'
import { useLocation } from '@/features/drops/data-access/use-location'
import { compassPoint, dropColor, dropEmoji, G } from '@/features/drops/ui/drop-theme'
import { DropsUiCard, DropsUiRadar, type RadarDrop, withGeometry } from '@/features/drops/ui/drops-ui-radar'
import { GoldButton } from '@/features/drops/ui/drops-ui-gold-button'

const NEARBY_M = 5_000

export function DropsFeatureRadar() {
  const router = useRouter()
  const location = useLocation()
  const drops = useDrops()

  const me = location.status === 'ready' ? location.coords : null
  const withGeo = useMemo(() => (me && drops.data ? withGeometry(drops.data, me) : []), [drops.data, me])
  const live = withGeo.filter((d) => !d.empty)
  const nearby = live.filter((d) => d.distance <= NEARBY_M)
  const solNearby = nearby.reduce((sum, d) => sum + (Number(d.amountPerClaim) / 1e9) * (d.maxClaims - d.claimed), 0)
  const featured = live[0]

  // Buzz once when a claimable drop comes into range.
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
        <Text style={{ fontSize: 56 }}>🧭</Text>
        <Text style={{ color: G.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>
          Treasure needs a map
        </Text>
        <Text style={{ color: G.textMuted, textAlign: 'center' }}>
          Drops are hidden in real places. Allow location access to see the ones around you.
        </Text>
        <GoldButton icon="settings-outline" label="Open settings" onPress={() => Linking.openSettings()} />
      </Centered>
    )
  }

  if (location.status !== 'ready') {
    return (
      <Centered>
        <ActivityIndicator color={G.gold} size="large" />
        <Text style={{ color: G.textMuted }}>
          {location.status === 'error' ? location.message : 'Locking onto your position…'}
        </Text>
      </Centered>
    )
  }

  const open = (address: string) => router.push({ params: { address }, pathname: '/radar/[address]' })

  return (
    <ScrollView
      contentContainerStyle={{ gap: 18, paddingBottom: 40, paddingHorizontal: 16, paddingTop: 8 }}
      refreshControl={
        <RefreshControl colors={[G.gold]} onRefresh={() => void drops.refetch()} refreshing={drops.isRefetching} />
      }
      style={{ backgroundColor: G.bg, flex: 1 }}
    >
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stat label="drops near you" value={String(nearby.length)} />
        <Stat gold label="SOL up for grabs" value={trimSol(solNearby)} />
      </View>

      <DropsUiRadar drops={withGeo} heading={location.heading} onSelect={(d) => open(d.address)} />

      {featured ? <Featured drop={featured} onPress={() => open(featured.address)} /> : null}

      <GoldButton icon="add-circle" label="Hide a drop here" onPress={() => router.push('/radar/create')} />

      <Text style={{ color: G.text, fontSize: 20, fontWeight: '800', marginTop: 4 }}>All drops</Text>
      {drops.isLoading ? <ActivityIndicator color={G.gold} /> : null}
      {drops.error ? (
        <Text style={{ color: G.danger }}>Could not load drops: {String(drops.error.message)}</Text>
      ) : null}
      {drops.data && withGeo.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 6, padding: 24 }}>
          <Text style={{ fontSize: 40 }}>🗺️</Text>
          <Text style={{ color: G.textMuted, textAlign: 'center' }}>
            No treasure here yet. Hide the first drop and make someone&apos;s day.
          </Text>
        </View>
      ) : null}
      {withGeo.slice(0, 40).map((d) => (
        <DropsUiCard drop={d} key={d.address} onPress={() => open(d.address)} />
      ))}
      <Text style={{ color: G.textMuted, fontSize: 11, textAlign: 'center' }}>
        GPS ±{Math.round(location.coords.accuracy ?? 0)} m · Solana devnet
      </Text>
    </ScrollView>
  )
}

function Featured({ drop, onPress }: { drop: RadarDrop; onPress(): void }) {
  const color = dropColor(drop.color)
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: color.soft,
        borderColor: drop.inRange ? G.gold : color.main,
        borderRadius: 24,
        borderWidth: 2,
        gap: 6,
        opacity: pressed ? 0.85 : 1,
        padding: 18,
      })}
    >
      <Text style={{ color: color.main, fontSize: 12, fontWeight: '800', letterSpacing: 1.5 }}>
        {drop.inRange ? 'YOU FOUND ONE' : 'NEAREST TREASURE'}
      </Text>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <Text style={{ fontSize: 44 }}>{dropEmoji(drop.emoji)}</Text>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: G.text, fontSize: 20, fontWeight: '800' }}>
            {drop.title || 'Untitled drop'}
          </Text>
          <Text style={{ color: G.text, fontSize: 15 }}>{Number(drop.amountPerClaim) / 1e9} SOL waiting</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: drop.inRange ? G.gold : G.text, fontSize: 22, fontWeight: '900' }}>
            {drop.inRange ? 'HERE' : formatDistance(drop.distance)}
          </Text>
          {!drop.inRange ? (
            <Text style={{ color: G.textMuted, fontSize: 13 }}>{compassPoint(drop.bearing)}</Text>
          ) : null}
        </View>
      </View>
      {drop.hint ? (
        <Text numberOfLines={2} style={{ color: G.textMuted, fontStyle: 'italic' }}>
          “{drop.hint}”
        </Text>
      ) : null}
    </Pressable>
  )
}

function Stat({ gold, label, value }: { gold?: boolean; label: string; value: string }) {
  return (
    <View
      style={{ backgroundColor: G.surface, borderColor: G.border, borderRadius: 18, borderWidth: 1, flex: 1, padding: 14 }}
    >
      <Text style={{ color: gold ? G.gold : G.text, fontSize: 26, fontWeight: '900' }}>{value}</Text>
      <Text style={{ color: G.textMuted, fontSize: 12 }}>{label}</Text>
    </View>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', backgroundColor: G.bg, flex: 1, gap: 16, justifyContent: 'center', padding: 32 }}>
      {children}
    </View>
  )
}

function trimSol(n: number) {
  if (n === 0) return '0'
  return n >= 10 ? n.toFixed(1) : String(+n.toFixed(3))
}
