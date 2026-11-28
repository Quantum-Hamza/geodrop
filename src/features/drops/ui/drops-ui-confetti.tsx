import { useEffect, useMemo } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'

import { DROP_COLORS } from '@/features/drops/ui/drop-theme'

const PIECES = 36

/** Deterministic pseudo-random in [0, 1) so rendering stays pure. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

/** One-shot confetti burst that falls from the top of the screen. */
export function DropsUiConfetti() {
  const { height, width } = useWindowDimensions()
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        color: DROP_COLORS[i % DROP_COLORS.length].main,
        delay: rand(i * 7 + 1) * 400,
        drift: (rand(i * 7 + 2) - 0.5) * 160,
        duration: 1800 + rand(i * 7 + 3) * 1400,
        size: 6 + rand(i * 7 + 4) * 8,
        spin: (rand(i * 7 + 5) > 0.5 ? 1 : -1) * (360 + rand(i * 7 + 6) * 720),
        x: rand(i * 7 + 7) * width,
      })),
    [width],
  )

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Piece fall={height + 40} key={i} {...p} />
      ))}
    </View>
  )
}

function Piece({
  color,
  delay,
  drift,
  duration,
  fall,
  size,
  spin,
  x,
}: {
  color: string
  delay: number
  drift: number
  duration: number
  fall: number
  size: number
  spin: number
  x: number
}) {
  const t = useSharedValue(0)
  useEffect(() => {
    t.value = withDelay(delay, withTiming(1, { duration, easing: Easing.in(Easing.quad) }))
  }, [delay, duration, t])

  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value * 0.6,
    transform: [
      { translateX: x + drift * t.value },
      { translateY: -40 + fall * t.value },
      { rotate: `${spin * t.value}deg` },
    ],
  }))

  return (
    <Animated.View
      style={[
        { backgroundColor: color, borderRadius: 2, height: size * 1.6, position: 'absolute', width: size },
        style,
      ]}
    />
  )
}
