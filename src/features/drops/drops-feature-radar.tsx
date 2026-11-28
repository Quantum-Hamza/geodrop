import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Spinner } from 'heroui-native/spinner'
import * as Haptics from 'expo-haptics'
import { useEffect, useMemo, useRef } from 'react'
import { Linking, RefreshControl, ScrollView, Text, View } from 'react-native'

import { useDrops } from '@/features/drops/data-access/use-drops'
import { useLocation } from '@/features/drops/data-access/use-location'
import { DropsUiListItem, DropsUiRadar, withGeometry } from '@/features/drops/ui/drops-ui-radar'

export function DropsFeatureRadar() {
  const router = useRouter()
  const location = useLocation()
  const drops = useDrops()

  const me = location.status === 'ready' ? location.coords : null
  const withGeo = useMemo(
    () => (me && drops.data ? withGeometry(drops.data, me) : []),
    [drops.data, me],
  )

  // Buzz once when a claimable drop comes into range.
  const buzzed = useRef(new Set<string>())
  useEffect(() => {
    for (const d of withGeo) {
      if (d.inRange && d.claimed < d.maxClaims && !buzzed.current.has(d.address)) {
        buzzed.current.add(d.address)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
      }
    }
  }, [withGeo])

  if (location.status === 'denied') {
    return (
      <Centered>
        <Ionicons color="#6B7280" name="location-outline" size={48} />
        <Text className="text-center text-lg font-semibold text-neutral-900 dark:text-neutral-50">
          Geodrop needs your location
        </Text>
        <Text className="text-center text-neutral-500">
          Drops are hidden in real places. Allow location access to see the ones around you.
        </Text>
        <Button onPress={() => Linking.openSettings()}>Open settings</Button>
      </Centered>
    )
  }

  if (location.status !== 'ready') {
    return (
      <Centered>
        <Spinner />
        <Text className="text-neutral-500">
          {location.status === 'error' ? location.message : 'Finding your position…'}
        </Text>
      </Centered>
    )
  }

  const open = (address: string) => router.push({ params: { address }, pathname: '/radar/[address]' })

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-black"
      contentContainerClassName="gap-4 px-4 pb-8 pt-2"
      refreshControl={<RefreshControl onRefresh={() => void drops.refetch()} refreshing={drops.isRefetching} />}
    >
      <DropsUiRadar drops={withGeo} heading={location.heading} onSelect={(d) => open(d.address)} />

      <Button onPress={() => router.push('/radar/create')}>
        <View className="flex-row items-center gap-2">
          <Ionicons color="white" name="add-circle-outline" size={20} />
          <Button.Label>Drop SOL here</Button.Label>
        </View>
      </Button>

      <Text className="text-lg font-bold text-neutral-900 dark:text-neutral-50">Nearby drops</Text>
      {drops.isLoading ? <Spinner /> : null}
      {drops.error ? (
        <Text className="text-red-500">Could not load drops: {String(drops.error.message)}</Text>
      ) : null}
      {drops.data && withGeo.length === 0 ? (
        <Text className="text-neutral-500">No drops yet. Be the first: tap "Drop SOL here".</Text>
      ) : null}
      {withGeo.slice(0, 30).map((d) => (
        <DropsUiListItem drop={d} key={d.address} onPress={() => open(d.address)} />
      ))}
      <Text className="text-center text-xs text-neutral-500">
        GPS accuracy ±{Math.round(location.coords.accuracy ?? 0)} m
      </Text>
    </ScrollView>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View className="flex-1 items-center justify-center gap-4 bg-white px-8 dark:bg-black">{children}</View>
}
