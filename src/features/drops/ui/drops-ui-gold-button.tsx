import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, Text } from 'react-native'

import { G } from '@/features/drops/ui/drop-theme'

export function GoldButton({
  disabled,
  icon,
  label,
  onPress,
}: {
  disabled?: boolean
  icon?: keyof typeof Ionicons.glyphMap
  label: string
  onPress(): void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: disabled ? G.surfaceHigh : G.gold,
        borderRadius: 18,
        flexDirection: 'row',
        gap: 8,
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
        paddingVertical: 16,
      })}
    >
      {icon ? <Ionicons color={disabled ? G.textMuted : G.bg} name={icon} size={20} /> : null}
      <Text style={{ color: disabled ? G.textMuted : G.bg, fontSize: 17, fontWeight: '800' }}>{label}</Text>
    </Pressable>
  )
}
