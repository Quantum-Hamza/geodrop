import { useEffect } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import Svg, {
  Circle,
  Defs,
  G as SvgG,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg'

import { bearingDegrees, distanceMeters, formatDistance, fromE6, type LatLng } from '@/features/drops/data-access/geo'
import type { DropWithAddress } from '@/features/drops/data-access/use-drops'
import { compassPoint, dropCode, dropColor, dropEmoji, F, G } from '@/features/drops/ui/drop-theme'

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
  const target =
    drops
      .filter((d) => !d.empty)
      .slice(0, 3)
      .at(-1)?.distance ?? 0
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
  const dial = c - 2 // outer edge of the compass dial
  const face = dial - 24 // radar face inside the tick ring
  const range = pickRange(drops)
  const rotation = -(heading ?? 0)

  const sweep = useSharedValue(0)
  const pulse = useSharedValue(0)
  useEffect(() => {
    sweep.value = withRepeat(withTiming(360, { duration: 5000, easing: Easing.linear }), -1, false)
    pulse.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false)
  }, [pulse, sweep])
  const sweepStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${sweep.value}deg` }] }))
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - pulse.value),
    transform: [{ scale: 0.6 + pulse.value * 1.6 }],
  }))

  const visible = drops.filter((d) => d.distance <= range * 1.05)
  const a = (28 * Math.PI) / 180
  const wedge = `M ${c} ${c} L ${c} ${c - face} A ${face} ${face} 0 0 0 ${c - face * Math.sin(a)} ${c - face * Math.cos(a)} Z`
  // "Where you're facing" cone. The radar turns so your heading is always straight up.
  const fov = (22 * Math.PI) / 180
  const cone = `M ${c} ${c} L ${c - face * 0.55 * Math.sin(fov)} ${c - face * 0.55 * Math.cos(fov)} A ${face * 0.55} ${face * 0.55} 0 0 1 ${c + face * 0.55 * Math.sin(fov)} ${c - face * 0.55 * Math.cos(fov)} Z`
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5)
  const ringLabel = (f: number) => formatDistance(range * f)

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ height: size, width: size }}>
        <Svg height={size} width={size}>
          <Defs>
            <RadialGradient cx="50%" cy="50%" id="face" r="50%">
              <Stop offset="0" stopColor="#171B22" />
              <Stop offset="1" stopColor="#0F1216" />
            </RadialGradient>
            <RadialGradient cx="50%" cy="50%" id="cone" r="50%">
              <Stop offset="0" stopColor={G.accent} stopOpacity="0.22" />
              <Stop offset="1" stopColor={G.accent} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Dial */}
          <Circle cx={c} cy={c} fill={G.bg} r={dial} stroke={G.border} strokeWidth={1} />
          <Circle cx={c} cy={c} fill="url(#face)" r={face} stroke={G.border} strokeWidth={1} />

          <SvgG transform={`rotate(${rotation} ${c} ${c})`}>
            {ticks.map((deg) => {
              const major = deg % 30 === 0
              const rad = (deg * Math.PI) / 180
              const r1 = face + 3
              const r2 = face + (major ? 9 : 5)
              return (
                <Line
                  key={deg}
                  stroke={major ? G.textMuted : G.border}
                  strokeWidth={major ? 1.5 : 1}
                  x1={c + r1 * Math.sin(rad)}
                  x2={c + r2 * Math.sin(rad)}
                  y1={c - r1 * Math.cos(rad)}
                  y2={c - r2 * Math.cos(rad)}
                />
              )
            })}
            {(['N', 'E', 'S', 'W'] as const).map((label, i) => {
              const rad = (i * 90 * Math.PI) / 180
              const lr = face + 16
              const x = c + lr * Math.sin(rad)
              const y = c - lr * Math.cos(rad)
              return (
                <SvgText
                  fill={label === 'N' ? G.accent : G.textMuted}
                  fontFamily={F.semibold}
                  fontSize={11}
                  key={label}
                  transform={`rotate(${-rotation} ${x} ${y})`}
                  textAnchor="middle"
                  x={x}
                  y={y + 4}
                >
                  {label}
                </SvgText>
              )
            })}
            <Line stroke={G.border} strokeDasharray="2 5" x1={c} x2={c} y1={c - face} y2={c + face} />
            <Line stroke={G.border} strokeDasharray="2 5" x1={c - face} x2={c + face} y1={c} y2={c} />
          </SvgG>

          {[1 / 3, 2 / 3].map((f) => (
            <Circle cx={c} cy={c} fill="none" key={f} r={face * f} stroke={G.border} strokeWidth={1} />
          ))}
          {[1 / 3, 2 / 3].map((f) => (
            <SvgText
              fill={G.textMuted}
              fillOpacity={0.7}
              fontFamily={F.medium}
              fontSize={9}
              key={f}
              x={c + face * f * 0.707 + 3}
              y={c - face * f * 0.707 - 3}
            >
              {ringLabel(f)}
            </SvgText>
          ))}

          {heading !== null ? <Path d={cone} fill="url(#cone)" /> : null}

          <Circle cx={c} cy={c} fill={G.bg} r={8} />
          <Circle cx={c} cy={c} fill={G.accent} r={5} />
          <SvgG transform={`rotate(${rotation} ${c} ${c})`}>
            {visible.map((d) => {
              const dist = Math.min(d.distance / range, 1) * (face - 18)
              const rad = (d.bearing * Math.PI) / 180
              const x = c + dist * Math.sin(rad)
              const y = c - dist * Math.cos(rad)
              const tint = d.empty ? G.border : d.inRange ? G.accent : dropColor(d.color).main
              return (
                <SvgG key={d.address} onPress={() => onSelect(d)} opacity={d.empty ? 0.35 : 1}>
                  <Circle cx={x} cy={y} fill={tint} fillOpacity={0.12} r={21} />
                  <Circle cx={x} cy={y} fill={G.bg} r={15} stroke={tint} strokeWidth={d.inRange ? 2 : 1.25} />
                  {/* Counter-rotate the emoji so it stays upright as the radar turns. */}
                  <SvgText
                    fontSize={15}
                    transform={`rotate(${-rotation} ${x} ${y})`}
                    textAnchor="middle"
                    x={x}
                    y={y + 5}
                  >
                    {dropEmoji(d.emoji)}
                  </SvgText>
                </SvgG>
              )
            })}
          </SvgG>
        </Svg>

        {/* Pulse around you */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              borderColor: G.accent,
              borderRadius: 20,
              borderWidth: 1.5,
              height: 40,
              left: c - 20,
              position: 'absolute',
              top: c - 20,
              width: 40,
            },
            pulseStyle,
          ]}
        />
        {/* Sweep */}
        <Animated.View
          pointerEvents="none"
          style={[{ height: size, left: 0, position: 'absolute', top: 0, width: size }, sweepStyle]}
        >
          <Svg height={size} width={size}>
            <Defs>
              <LinearGradient id="beam" x1="1" x2="0" y1="0" y2="0">
                <Stop offset="0" stopColor={G.accent} stopOpacity="0.14" />
                <Stop offset="1" stopColor={G.accent} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Path d={wedge} fill="url(#beam)" />
            <Line stroke={G.accent} strokeOpacity={0.35} strokeWidth={1} x1={c} x2={c} y1={c} y2={c - face} />
          </Svg>
        </Animated.View>
      </View>
      <Text style={{ color: G.textMuted, fontFamily: F.regular, fontSize: 12, marginTop: 8 }}>
        Showing {formatDistance(range)} around you
        {heading === null ? ' · north is up' : ' · turn to explore'}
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
        <Text style={{ fontFamily: F.regular, fontSize: 22 }}>{dropEmoji(drop.emoji)}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
          <Text numberOfLines={1} style={{ color: G.text, flexShrink: 1, fontFamily: F.semibold, fontSize: 16 }}>
            {drop.title || 'Untitled drop'}
          </Text>
          <DropsUiCode address={drop.address} />
        </View>
        <Text numberOfLines={1} style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 13 }}>
          {drop.empty
            ? 'All claimed'
            : drop.inRange
              ? `You're here · ${left} left`
              : `${formatDistance(drop.distance)} ${compassPoint(drop.bearing)} · ${left} left`}
        </Text>
      </View>
      <Text style={{ color: G.textMuted, fontSize: 13, fontFamily: F.medium }}>{sol} SOL</Text>
    </Pressable>
  )
}

/** Small monospace-style pill with the drop's short ID. */
export function DropsUiCode({ address }: { address: string }) {
  return (
    <View
      style={{
        backgroundColor: G.surfaceHigh,
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 1,
      }}
    >
      <Text style={{ color: G.textMuted, fontFamily: F.medium, fontSize: 11, letterSpacing: 0.3 }}>
        {dropCode(address)}
      </Text>
    </View>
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
