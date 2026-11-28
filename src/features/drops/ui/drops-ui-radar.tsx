import { useEffect } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Defs, G, Line, RadialGradient, Stop, Text as SvgText } from 'react-native-svg'

import { bearingDegrees, distanceMeters, formatDistance, fromE6, type LatLng } from '@/features/drops/data-access/geo'
import type { DropWithAddress } from '@/features/drops/data-access/use-drops'

const RANGES = [100, 250, 500, 1_000, 2_500, 5_000, 10_000, 25_000]

export type RadarDrop = DropWithAddress & { distance: number; bearing: number; inRange: boolean }

export function withGeometry(drops: DropWithAddress[], me: LatLng): RadarDrop[] {
  return drops
    .map((d) => {
      const at = { latitude: fromE6(d.latE6), longitude: fromE6(d.lngE6) }
      const distance = distanceMeters(me, at)
      return { ...d, bearing: bearingDegrees(me, at), distance, inRange: distance <= d.radiusM }
    })
    .sort((a, b) => a.distance - b.distance)
}

/** Pick the smallest ring scale that shows the nearest few drops. */
function pickRange(drops: RadarDrop[]) {
  const target = drops.filter((d) => d.claimed < d.maxClaims).slice(0, 3).at(-1)?.distance ?? 0
  return RANGES.find((r) => r >= target * 1.15) ?? RANGES.at(-1)!
}

export function DropsUiRadar({
  drops,
  heading,
  onSelect,
}: {
  drops: RadarDrop[]
  heading: number | null
  onSelect(drop: RadarDrop): void
}) {
  const { width } = useWindowDimensions()
  const size = Math.min(width - 32, 380)
  const c = size / 2
  const r = c - 14
  const range = pickRange(drops)
  const rotation = -(heading ?? 0)

  const sweep = useSharedValue(0)
  useEffect(() => {
    sweep.value = withRepeat(withTiming(360, { duration: 3500, easing: Easing.linear }), -1, false)
  }, [sweep])
  const sweepStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${sweep.value}deg` }] }))

  const visible = drops.filter((d) => d.distance <= range * 1.05)

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ height: size, width: size }}>
        <Svg height={size} width={size}>
          <Defs>
            <RadialGradient cx="50%" cy="50%" id="bg" r="50%">
              <Stop offset="0" stopColor="#0B3D2E" stopOpacity="1" />
              <Stop offset="1" stopColor="#03140F" stopOpacity="1" />
            </RadialGradient>
          </Defs>
          <Circle cx={c} cy={c} fill="url(#bg)" r={r} stroke="#1F7A55" strokeWidth={2} />
          {[0.25, 0.5, 0.75].map((f) => (
            <Circle cx={c} cy={c} fill="none" key={f} r={r * f} stroke="#1F7A55" strokeOpacity={0.5} />
          ))}
          <G rotation={rotation} origin={`${c}, ${c}`}>
            <Line stroke="#1F7A55" strokeOpacity={0.4} x1={c} x2={c} y1={c - r} y2={c + r} />
            <Line stroke="#1F7A55" strokeOpacity={0.4} x1={c - r} x2={c + r} y1={c} y2={c} />
            <SvgText fill="#4ADE80" fontSize={14} fontWeight="bold" textAnchor="middle" x={c} y={c - r + 18}>
              N
            </SvgText>
            {visible.map((d) => {
              const dist = Math.min(d.distance / range, 1) * r
              const rad = (d.bearing * Math.PI) / 180
              const x = c + dist * Math.sin(rad)
              const y = c - dist * Math.cos(rad)
              const empty = d.claimed >= d.maxClaims
              const color = empty ? '#6B7280' : d.inRange ? '#FACC15' : '#4ADE80'
              return (
                <G key={d.address} onPress={() => onSelect(d)}>
                  <Circle cx={x} cy={y} fill={color} fillOpacity={0.25} r={16} />
                  <Circle cx={x} cy={y} fill={color} r={7} stroke="#03140F" strokeWidth={2} />
                </G>
              )
            })}
          </G>
          <Circle cx={c} cy={c} fill="#208AEF" r={8} stroke="#FFFFFF" strokeWidth={3} />
        </Svg>
        <Animated.View
          pointerEvents="none"
          style={[{ height: size, left: 0, position: 'absolute', top: 0, width: size }, sweepStyle]}
        >
          <Svg height={size} width={size}>
            <Line stroke="#4ADE80" strokeOpacity={0.6} strokeWidth={2} x1={c} x2={c} y1={c} y2={c - r} />
          </Svg>
        </Animated.View>
      </View>
      <View className="mt-2 flex-row items-center gap-4">
        <Text className="text-sm text-neutral-500">Edge: {formatDistance(range)}</Text>
        <Legend color="#4ADE80" label="Drop" />
        <Legend color="#FACC15" label="In range" />
        <Legend color="#6B7280" label="Empty" />
      </View>
      {heading === null ? (
        <Text className="mt-1 text-xs text-neutral-500">No compass: north is up</Text>
      ) : null}
    </View>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1">
      <View style={{ backgroundColor: color, borderRadius: 5, height: 10, width: 10 }} />
      <Text className="text-xs text-neutral-500">{label}</Text>
    </View>
  )
}

export function DropsUiListItem({ drop, onPress }: { drop: RadarDrop; onPress(): void }) {
  const empty = drop.claimed >= drop.maxClaims
  const sol = Number(drop.amountPerClaim) / 1e9
  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-2xl border border-neutral-200 p-4 active:opacity-70 dark:border-neutral-800"
      onPress={onPress}
    >
      <View
        style={{
          backgroundColor: empty ? '#6B7280' : drop.inRange ? '#FACC15' : '#4ADE80',
          borderRadius: 7,
          height: 14,
          width: 14,
        }}
      />
      <View className="flex-1">
        <Text className="text-base font-semibold text-neutral-900 dark:text-neutral-50" numberOfLines={1}>
          {drop.title || 'Untitled drop'}
        </Text>
        <Text className="text-sm text-neutral-500">
          {sol} SOL · {drop.maxClaims - drop.claimed}/{drop.maxClaims} left
        </Text>
      </View>
      <Text className={drop.inRange ? 'font-bold text-yellow-500' : 'text-neutral-500'}>
        {drop.inRange ? 'In range' : formatDistance(drop.distance)}
      </Text>
    </Pressable>
  )
}
