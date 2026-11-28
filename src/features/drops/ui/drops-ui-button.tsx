import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, Text } from 'react-native'

import { G } from '@/features/drops/ui/drop-theme'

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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: disabled ? G.surfaceHigh : primary ? G.accent : G.surface,
        borderColor: primary ? 'transparent' : G.border,
        borderRadius: 14,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 8,
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
        paddingVertical: 15,
      })}
    >
      {icon ? <Ionicons color={fg} name={icon} size={18} /> : null}
      <Text style={{ color: fg, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  )
}
