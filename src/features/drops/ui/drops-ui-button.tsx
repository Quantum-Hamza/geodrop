import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { Pressable, Text } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { F, G } from '@/features/drops/ui/drop-theme'

export function PrimaryButton({
  disabled,
  icon,
  label,
  onPress,
  variant = 'primary',
}: {
  disabled?: boolean
  icon?: keyof typeof Ionicons.glyphMap
  label: string
  onPress(): void
  variant?: 'primary' | 'secondary'
}) {
  const primary = variant === 'primary'
  const fg = disabled ? G.textMuted : primary ? G.onAccent : G.text
  const scale = useSharedValue(1)
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }))

  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          Haptics.selectionAsync().catch(() => undefined)
          onPress()
        }}
        onPressIn={() => scale.set(withSpring(0.97, { damping: 20, stiffness: 400 }))}
        onPressOut={() => scale.set(withSpring(1, { damping: 15, stiffness: 300 }))}
        style={{
          alignItems: 'center',
          backgroundColor: disabled ? G.surfaceHigh : primary ? G.accent : G.surface,
          borderColor: primary ? 'transparent' : G.border,
          borderRadius: 14,
          borderWidth: 1,
          flexDirection: 'row',
          gap: 8,
          justifyContent: 'center',
          paddingVertical: 15,
        }}
      >
        {icon ? <Ionicons color={fg} name={icon} size={18} /> : null}
        <Text style={{ color: fg, fontFamily: F.semibold, fontSize: 16 }}>{label}</Text>
      </Pressable>
    </Animated.View>
  )
}
