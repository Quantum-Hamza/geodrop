import { useEffect } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Defs, G as SvgG, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg'

import { bearingDegrees, distanceMeters, formatDistance, fromE6, type LatLng } from '@/features/drops/data-access/geo'
import type { DropWithAddress } from '@/features/drops/data-access/use-drops'
import { compassPoint, dropColor, dropEmoji, G } from '@/features/drops/ui/drop-theme'

const RANGES = [100, 250, 500, 1_000, 2_500, 5_000, 10_000, 25_000]

export type RadarDrop = DropWithAddress & { distance: number; bearing: number; inRange: boolean; empty: boolean }

export function withGeometry(drops: DropWithAddress[], me: LatLng): RadarDrop[] {
  return drops
    .map((d) => {
      const at = { latitude: fromE6(d.latE6), longitude: fromE6(d.lngE6) }
      const distance = distanceMeters(me, at)
      return {
        ...d,
        bearing: bearingDegrees(me, at),
        distance,
        empty: d.claimed >= d.maxClaims,
        inRange: distance <= d.radiusM,
      }
    })
    .sort((a, b) => Number(a.empty) - Number(b.empty) || a.distance - b.distance)
}

/** Smallest ring scale that shows the nearest few live drops. */
function pickRange(drops: RadarDrop[]) {
  const target = drops.filter((d) => !d.empty).slice(0, 3).at(-1)?.distance ?? 0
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
  const size = Math.min(width - 32, 340)
  const c = size / 2
  const r = c - 4
  const range = pickRange(drops)
  const rotation = -(heading ?? 0)

  const sweep = useSharedValue(0)
  useEffect(() => {
    sweep.value = withRepeat(withTiming(360, { duration: 5000, easing: Easing.linear }), -1, false)
  }, [sweep])
  const sweepStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${sweep.value}deg` }] }))

  const visible = drops.filter((d) => d.distance <= range * 1.05)
  const a = (30 * Math.PI) / 180
  const wedge = `M ${c} ${c} L ${c} ${c - r} A ${r} ${r} 0 0 0 ${c - r * Math.sin(a)} ${c - r * Math.cos(a)} Z`

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ height: size, width: size }}>
        <Svg height={size} width={size}>
          <Circle cx={c} cy={c} fill={G.surface} r={r} stroke={G.border} strokeWidth={1} />
          {[1 / 3, 2 / 3].map((f) => (
            <Circle cx={c} cy={c} fill="none" key={f} r={r * f} stroke={G.border} strokeWidth={1} />
          ))}
          <SvgG origin={`${c}, ${c}`} rotation={rotation}>
            <Line stroke={G.border} x1={c} x2={c} y1={c - r} y2={c + r} />
            <Line stroke={G.border} x1={c - r} x2={c + r} y1={c} y2={c} />
            <SvgText fill={G.textMuted} fontSize={12} fontWeight="600" textAnchor="middle" x={c} y={c - r + 16}>
              N
            </SvgText>
            {visible.map((d) => {
              const dist = Math.min(d.distance / range, 1) * (r - 20)
              const rad = (d.bearing * Math.PI) / 180
              const x = c + dist * Math.sin(rad)
              const y = c - dist * Math.cos(rad)
              const ring = d.empty ? G.border : d.inRange ? G.accent : dropColor(d.color).main
              return (
                <SvgG key={d.address} onPress={() => onSelect(d)} opacity={d.empty ? 0.4 : 1}>
                  <Circle cx={x} cy={y} fill={G.bg} r={15} stroke={ring} strokeWidth={d.inRange ? 2.5 : 1.5} />
                  {/* Counter-rotate the emoji so it stays upright as the radar turns. */}
                  <SvgText fontSize={15} origin={`${x}, ${y}`} rotation={-rotation} textAnchor="middle" x={x} y={y + 5}>
                    {dropEmoji(d.emoji)}
                  </SvgText>
                </SvgG>
              )
            })}
          </SvgG>
          <Circle cx={c} cy={c} fill={G.accent} fillOpacity={0.15} r={12} />
          <Circle cx={c} cy={c} fill={G.accent} r={5} />
        </Svg>
        <Animated.View
          pointerEvents="none"
          style={[{ height: size, left: 0, position: 'absolute', top: 0, width: size }, sweepStyle]}
        >
          <Svg height={size} width={size}>
            <Defs>
              <LinearGradient id="beam" x1="1" x2="0" y1="0" y2="0">
                <Stop offset="0" stopColor={G.accent} stopOpacity="0.12" />
                <Stop offset="1" stopColor={G.accent} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Path d={wedge} fill="url(#beam)" />
          </Svg>
        </Animated.View>
      </View>
      <Text style={{ color: G.textMuted, fontSize: 12, marginTop: 8 }}>
        Radius {formatDistance(range)}
        {heading === null ? ' · north up' : ''}
      </Text>
    </View>
  )
}

export function DropsUiCard({ drop, onPress }: { drop: RadarDrop; onPress(): void }) {
  const color = dropColor(drop.color)
  const sol = Number(drop.amountPerClaim) / 1e9
  const left = drop.maxClaims - drop.claimed
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: pressed ? G.surfaceHigh : G.surface,
        borderColor: drop.inRange && !drop.empty ? G.accent : G.border,
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 12,
        opacity: drop.empty ? 0.5 : 1,
        padding: 14,
      })}
    >
      <View
        style={{
          alignItems: 'center',
          backgroundColor: color.soft,
          borderRadius: 12,
          height: 44,
          justifyContent: 'center',
          width: 44,
        }}
      >
        <Text style={{ fontSize: 22 }}>{dropEmoji(drop.emoji)}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ color: G.text, fontSize: 16, fontWeight: '600' }}>
          {drop.title || 'Untitled drop'}
        </Text>
        <Text numberOfLines={1} style={{ color: G.textMuted, fontSize: 13 }}>
          {drop.empty
            ? 'All claimed'
            : drop.inRange
              ? `You're here · ${left} left`
              : `${formatDistance(drop.distance)} ${compassPoint(drop.bearing)} · ${left} left`}
        </Text>
      </View>
      <Text style={{ color: G.textMuted, fontSize: 13, fontWeight: '500' }}>{sol} SOL</Text>
    </Pressable>
  )
}

export function ClaimsBar({ claimed, color, max }: { claimed: number; color: string; max: number }) {
  const left = Math.max(0, max - claimed)
  return (
    <View style={{ backgroundColor: G.surfaceHigh, borderRadius: 3, height: 4, overflow: 'hidden' }}>
      <View style={{ backgroundColor: color, height: 4, width: `${(left / Math.max(1, max)) * 100}%` }} />
    </View>
  )
}
