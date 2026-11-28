import { useEffect } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'

import { GoldButton } from '@/features/drops/ui/drops-ui-gold-button'
import { G } from '@/features/drops/ui/drop-theme'
import { DropsUiConfetti } from '@/features/drops/ui/drops-ui-confetti'

export function DropsFeatureCelebration({
  emoji,
  message,
  onDone,
  signature,
  sol,
  title,
}: {
  emoji: string
  message: string
  onDone(): void
  signature: string
  sol: number
  title: string
}) {
  const pop = useSharedValue(0)
  useEffect(() => {
    pop.value = withSequence(withTiming(0, { duration: 150 }), withSpring(1, { damping: 7, stiffness: 120 }))
  }, [pop])
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))

  return (
    <View style={{ alignItems: 'center', backgroundColor: G.bg, flex: 1, gap: 14, justifyContent: 'center', padding: 28 }}>
      <Animated.Text style={[{ fontSize: 110 }, popStyle]}>{emoji}</Animated.Text>
      <Text style={{ color: G.gold, fontSize: 14, fontWeight: '800', letterSpacing: 2 }}>TREASURE FOUND</Text>
      <Text style={{ color: G.text, fontSize: 44, fontWeight: '900' }}>+{sol} SOL</Text>
      <Text style={{ color: G.textMuted, fontSize: 16 }}>from “{title || 'a drop'}”</Text>

      {message ? (
        <View
          style={{
            alignSelf: 'stretch',
            backgroundColor: G.surface,
            borderColor: G.gold,
            borderRadius: 20,
            borderWidth: 1,
            gap: 6,
            marginTop: 8,
            padding: 18,
          }}
        >
          <Text style={{ color: G.gold, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 }}>💌 A NOTE FROM THE CREATOR</Text>
          <Text style={{ color: G.text, fontSize: 17, lineHeight: 24 }}>{message}</Text>
        </View>
      ) : null}

      <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 12 }}>
        <GoldButton icon="radio" label="Back to the hunt" onPress={onDone} />
        <Pressable
          onPress={() => Linking.openURL(`https://explorer.solana.com/tx/${signature}?cluster=devnet`)}
          style={{ alignItems: 'center', padding: 10 }}
        >
          <Text style={{ color: G.green, fontWeight: '700' }}>View on Solana Explorer</Text>
        </Pressable>
      </View>
      <DropsUiConfetti />
    </View>
  )
}
