import { useEffect } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'

import { PrimaryButton } from '@/features/drops/ui/drops-ui-button'
import { F, G } from '@/features/drops/ui/drop-theme'
import { DropsUiConfetti } from '@/features/drops/ui/drops-ui-confetti'

export function DropsFeatureCelebration({
  emoji,
  message,
  onDone,
  dropAddress,
  signature,
  sol,
  title,
}: {
  emoji: string
  message: string
  onDone(): void
  dropAddress: string
  /** Null when the wallet errored but the claim was found on-chain anyway. */
  signature: string | null
  sol: number
  title: string
}) {
  const pop = useSharedValue(0)
  useEffect(() => {
    pop.value = withSequence(withTiming(0, { duration: 150 }), withSpring(1, { damping: 7, stiffness: 120 }))
  }, [pop])
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))

  return (
    <View
      style={{ alignItems: 'center', backgroundColor: G.bg, flex: 1, gap: 14, justifyContent: 'center', padding: 28 }}
    >
      <Animated.Text style={[{ fontSize: 80 }, popStyle]}>{emoji}</Animated.Text>
      <Text style={{ color: G.accent, fontSize: 15, fontFamily: F.semibold }}>Drop claimed</Text>
      <Text style={{ color: G.text, fontSize: 36, fontFamily: F.displayBold }}>+{sol} SOL</Text>
      <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 15 }}>from {title || 'a drop'}</Text>

      {message ? (
        <View
          style={{
            alignSelf: 'stretch',
            backgroundColor: G.surface,
            borderColor: G.border,
            borderRadius: 16,
            borderWidth: 1,
            gap: 6,
            marginTop: 8,
            padding: 18,
          }}
        >
          <Text style={{ color: G.textMuted, fontSize: 13, fontFamily: F.medium }}>Note from the creator</Text>
          <Text style={{ fontFamily: F.regular, color: G.text, fontSize: 16, lineHeight: 23 }}>{message}</Text>
        </View>
      ) : null}

      <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 12 }}>
        <PrimaryButton label="Done" onPress={onDone} />
        <Pressable
          onPress={() =>
            Linking.openURL(
              signature
                ? `https://explorer.solana.com/tx/${signature}?cluster=devnet`
                : `https://explorer.solana.com/address/${dropAddress}?cluster=devnet`,
            )
          }
          style={{ alignItems: 'center', padding: 10 }}
        >
          <Text style={{ color: G.textMuted, fontFamily: F.medium }}>View transaction on Solana Explorer</Text>
        </Pressable>
      </View>
      <DropsUiConfetti />
    </View>
  )
}
