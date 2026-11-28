import { ScrollView, Text, View } from 'react-native'

import { GEODROP_PROGRAM_PROGRAM_ADDRESS } from '@/generated/geodrop'
import { F, G } from '@/features/drops/ui/drop-theme'

const SECTIONS: { title: string; body: string }[] = [
  {
    body: 'Someone hides a drop by locking SOL at a real place. Anyone who physically walks there can claim a share. A Solana program holds the SOL and checks your distance on-chain before paying out, so nobody, including us, can move it.',
    title: 'How Geodrop works',
  },
  {
    body: 'Your location places you on the radar while the app is open. If you turn on Nearby alerts, Android also watches the closest drops in the background and wakes Geodrop when you enter one; that check happens on your phone and nothing is sent anywhere. When you claim, the coordinates you send are stored with your claim on Solana, which is public.',
    title: 'Location',
  },
  {
    body: 'The proof photo never leaves your phone. Only its SHA-256 fingerprint is recorded on-chain, which proves a photo existed at claim time without revealing it.',
    title: 'Photos',
  },
  {
    body: 'Geodrop never sees your keys. Every action is signed in your own wallet through Mobile Wallet Adapter, and you approve each one.',
    title: 'Your wallet',
  },
  {
    body: 'Drop names, hints and reward messages are stored on Solana and are readable by anyone. Do not put real secrets in them. GPS can be spoofed; Seeker Genesis Token badges help show which creators are real Seeker owners.',
    title: 'Good to know',
  },
]

export function ProfileFeatureAbout() {
  return (
    <ScrollView
      contentContainerStyle={{ gap: 12, paddingBottom: 40, paddingHorizontal: 16, paddingTop: 4 }}
      style={{ backgroundColor: G.bg, flex: 1 }}
    >
      {SECTIONS.map((s) => (
        <View
          key={s.title}
          style={{
            backgroundColor: G.surface,
            borderColor: G.border,
            borderRadius: 16,
            borderWidth: 1,
            gap: 6,
            padding: 16,
          }}
        >
          <Text style={{ color: G.text, fontSize: 16, fontFamily: F.semibold }}>{s.title}</Text>
          <Text style={{ fontFamily: F.regular, color: G.textMuted, lineHeight: 21 }}>{s.body}</Text>
        </View>
      ))}
      <Text selectable style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 12, textAlign: 'center' }}>
        Program {GEODROP_PROGRAM_PROGRAM_ADDRESS}
      </Text>
    </ScrollView>
  )
}
