import { useEffect } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Defs, G as SvgG, Line, LinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg'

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
  const size = Math.min(width - 32, 360)
  const c = size / 2
  const r = c - 6
  const range = pickRange(drops)
  const rotation = -(heading ?? 0)

  const sweep = useSharedValue(0)
  useEffect(() => {
    sweep.value = withRepeat(withTiming(360, { duration: 4000, easing: Easing.linear }), -1, false)
  }, [sweep])
  const sweepStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${sweep.value}deg` }] }))

  const visible = drops.filter((d) => d.distance <= range * 1.05)
  // Sweep "beam": a 40° wedge that fades out behind the leading edge.
  const wedge = `M ${c} ${c} L ${c} ${c - r} A ${r} ${r} 0 0 0 ${c - r * Math.sin((40 * Math.PI) / 180)} ${c - r * Math.cos((40 * Math.PI) / 180)} Z`

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ height: size, width: size }}>
        <Svg height={size} width={size}>
          <Defs>
            <RadialGradient cx="50%" cy="50%" id="bg" r="50%">
              <Stop offset="0" stopColor="#0E3B27" />
              <Stop offset="1" stopColor="#03100B" />
            </RadialGradient>
          </Defs>
          <Circle cx={c} cy={c} fill="url(#bg)" r={r} stroke={G.border} strokeWidth={2} />
          {[0.25, 0.5, 0.75].map((f) => (
            <Circle cx={c} cy={c} fill="none" key={f} r={r * f} stroke={G.border} strokeDasharray="4 6" />
          ))}
          <SvgG origin={`${c}, ${c}`} rotation={rotation}>
            <Line stroke={G.border} x1={c} x2={c} y1={c - r} y2={c + r} />
            <Line stroke={G.border} x1={c - r} x2={c + r} y1={c} y2={c} />
            <SvgText fill={G.gold} fontSize={15} fontWeight="bold" textAnchor="middle" x={c} y={c - r + 20}>
              N
            </SvgText>
            {visible.map((d) => {
              const dist = Math.min(d.distance / range, 1) * (r - 18)
              const rad = (d.bearing * Math.PI) / 180
              const x = c + dist * Math.sin(rad)
              const y = c - dist * Math.cos(rad)
              const color = d.empty ? '#4B5563' : d.inRange ? G.gold : dropColor(d.color).main
              return (
                <SvgG key={d.address} onPress={() => onSelect(d)} opacity={d.empty ? 0.5 : 1}>
                  {d.inRange && !d.empty ? <Circle cx={x} cy={y} fill={G.gold} fillOpacity={0.18} r={26} /> : null}
                  <Circle cx={x} cy={y} fill={G.bg} r={16} stroke={color} strokeWidth={3} />
                  {/* Counter-rotate the emoji so it stays upright as the radar turns. */}
                  <SvgText
                    fontSize={16}
                    origin={`${x}, ${y}`}
                    rotation={-rotation}
                    textAnchor="middle"
                    x={x}
                    y={y + 6}
                  >
                    {dropEmoji(d.emoji)}
                  </SvgText>
                </SvgG>
              )
            })}
          </SvgG>
          <Circle cx={c} cy={c} fill={G.gold} fillOpacity={0.25} r={14} />
          <Circle cx={c} cy={c} fill={G.gold} r={7} stroke={G.bg} strokeWidth={2} />
        </Svg>
        <Animated.View
          pointerEvents="none"
          style={[{ height: size, left: 0, position: 'absolute', top: 0, width: size }, sweepStyle]}
        >
          <Svg height={size} width={size}>
            <Defs>
              <LinearGradient id="beam" x1="1" x2="0" y1="0" y2="0">
                <Stop offset="0" stopColor={G.green} stopOpacity="0.35" />
                <Stop offset="1" stopColor={G.green} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Path d={wedge} fill="url(#beam)" />
            <Line stroke={G.green} strokeOpacity={0.8} strokeWidth={2} x1={c} x2={c} y1={c} y2={c - r} />
          </Svg>
        </Animated.View>
      </View>
      <Text style={{ color: G.textMuted, fontSize: 12, marginTop: 6 }}>
        Edge of radar: {formatDistance(range)}
        {heading === null ? ' · no compass, north is up' : ''}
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
        backgroundColor: G.surface,
        borderColor: drop.inRange && !drop.empty ? G.gold : G.border,
        borderRadius: 20,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 14,
        opacity: drop.empty ? 0.55 : pressed ? 0.8 : 1,
        padding: 14,
      })}
    >
      <View
        style={{
          alignItems: 'center',
          backgroundColor: color.soft,
          borderColor: color.main,
          borderRadius: 16,
          borderWidth: 2,
          height: 56,
          justifyContent: 'center',
          width: 56,
        }}
      >
        <Text style={{ fontSize: 28 }}>{dropEmoji(drop.emoji)}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
          <Text numberOfLines={1} style={{ color: G.text, flex: 1, fontSize: 16, fontWeight: '700' }}>
            {drop.title || 'Untitled drop'}
          </Text>
          <Text style={{ color: drop.inRange ? G.gold : G.textMuted, fontSize: 13, fontWeight: '700' }}>
            {drop.empty ? 'Empty' : drop.inRange ? 'HERE' : `${formatDistance(drop.distance)} ${compassPoint(drop.bearing)}`}
          </Text>
        </View>
        <Text style={{ color: color.main, fontSize: 14, fontWeight: '700' }}>{sol} SOL per hunter</Text>
        <ClaimsBar claimed={drop.claimed} color={color.main} max={drop.maxClaims} />
        <Text style={{ color: G.textMuted, fontSize: 12 }}>
          {left} of {drop.maxClaims} left
        </Text>
      </View>
    </Pressable>
  )
}

export function ClaimsBar({ claimed, color, max }: { claimed: number; color: string; max: number }) {
  const left = Math.max(0, max - claimed)
  return (
    <View style={{ backgroundColor: G.surfaceHigh, borderRadius: 4, height: 6, overflow: 'hidden' }}>
      <View style={{ backgroundColor: color, height: 6, width: `${(left / Math.max(1, max)) * 100}%` }} />
    </View>
  )
}
