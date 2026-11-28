import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import Svg, { Circle, Path } from 'react-native-svg'

import { G } from '@/features/drops/ui/drop-theme'

/**
 * Arrow pointing at the drop relative to where the phone is facing.
 * Without a compass it points relative to north (heading 0).
 */
export function DropsUiCompass({
  bearing,
  color,
  heading,
  inRange,
  size = 120,
}: {
  bearing: number
  color: string
  heading: number | null
  inRange: boolean
  size?: number
}) {
  const target = bearing - (heading ?? 0)
  const angle = useSharedValue(target)
  useEffect(() => {
    // Rotate the short way round so the arrow doesn't spin 350° when crossing north.
    const current = angle.value
    const delta = ((target - current + 540) % 360) - 180
    angle.value = withSpring(current + delta, { damping: 18, stiffness: 90 })
  }, [angle, target])
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }))
  const c = size / 2

  return (
    <View style={{ height: size, width: size }}>
      <Svg height={size} width={size} style={{ position: 'absolute' }}>
        <Circle
          cx={c}
          cy={c}
          fill={G.bg}
          r={c - 1}
          stroke={inRange ? G.accent : G.border}
          strokeWidth={inRange ? 2 : 1}
        />
        <Circle cx={c} cy={c} fill="none" r={c - 14} stroke={G.border} strokeDasharray="2 6" />
      </Svg>
      {inRange ? (
        <Svg height={size} width={size} style={{ position: 'absolute' }}>
          <Circle cx={c} cy={c} fill={G.accent} fillOpacity={0.15} r={c * 0.45} />
          <Circle cx={c} cy={c} fill={G.accent} r={8} />
        </Svg>
      ) : (
        <Animated.View style={[{ height: size, position: 'absolute', width: size }, style]}>
          <Svg height={size} width={size}>
            <Path
              d={`M ${c} ${c - size * 0.34} L ${c + size * 0.13} ${c + size * 0.16} L ${c} ${c + size * 0.07} L ${c - size * 0.13} ${c + size * 0.16} Z`}
              fill={color}
            />
          </Svg>
        </Animated.View>
      )}
    </View>
  )
}
