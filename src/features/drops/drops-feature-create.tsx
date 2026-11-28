import Ionicons from '@expo/vector-icons/Ionicons'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native'

import { useCreateDrop } from '@/features/drops/data-access/use-drop-mutations'
import { useLocation } from '@/features/drops/data-access/use-location'
import { DROP_COLORS, DROP_EMOJIS, F, G, utf8Length } from '@/features/drops/ui/drop-theme'
import { PrimaryButton } from '@/features/drops/ui/drops-ui-button'

const RADII = [25, 50, 100, 250]
const LIMITS = { hint: 100, message: 140, title: 32 }

export function DropsFeatureCreate() {
  const router = useRouter()
  const wallet = useMobileWallet()
  const location = useLocation()
  const create = useCreateDrop()

  const [emoji, setEmoji] = useState<string>(DROP_EMOJIS[0])
  const [color, setColor] = useState(1)
  const [title, setTitle] = useState('')
  const [hint, setHint] = useState('')
  const [message, setMessage] = useState('')
  const [solPerClaim, setSolPerClaim] = useState('0.01')
  const [maxClaims, setMaxClaims] = useState('5')
  const [radius, setRadius] = useState(50)
  const [error, setError] = useState<string | null>(null)

  const sol = Number(solPerClaim.replace(',', '.'))
  const claims = Math.floor(Number(maxClaims))
  const total = sol * claims
  const tooLong =
    utf8Length(title.trim()) > LIMITS.title ||
    utf8Length(hint.trim()) > LIMITS.hint ||
    utf8Length(message.trim()) > LIMITS.message
  const valid =
    title.trim().length > 0 && !tooLong && sol > 0 && claims >= 1 && claims <= 1000 && location.status === 'ready'
  const theme = DROP_COLORS[color]

  if (!wallet.account) {
    return (
      <View style={{ backgroundColor: G.bg, flex: 1, gap: 16, justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontFamily: F.regular, color: G.textMuted, textAlign: 'center' }}>
          Connect a wallet to fund a drop.
        </Text>
        <PrimaryButton icon="wallet" label="Connect Wallet" onPress={() => void wallet.connect()} />
      </View>
    )
  }

  return (
    <ScrollView
      contentContainerStyle={{ gap: 20, paddingBottom: 48, paddingHorizontal: 16, paddingTop: 8 }}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: G.bg, flex: 1 }}
    >
      {/* Live preview */}
      <View
        style={{
          alignItems: 'center',
          backgroundColor: theme.soft,
          borderColor: G.border,
          borderRadius: 18,
          borderWidth: 1,
          gap: 4,
          padding: 20,
        }}
      >
        <Text style={{ color: G.textMuted, fontSize: 12, fontFamily: F.medium }}>Preview</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 44 }}>{emoji}</Text>
        <Text style={{ color: G.text, fontSize: 20, fontFamily: F.displayBold, textAlign: 'center' }}>
          {title.trim() || 'Name your drop'}
        </Text>
        <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 15 }}>
          {Number.isFinite(sol) ? sol : 0} SOL per person
        </Text>
        {hint.trim() ? (
          <Text style={{ fontFamily: F.regular, color: G.textMuted, textAlign: 'center' }}>Hint: {hint.trim()}</Text>
        ) : null}
      </View>

      <Section title="Pick an icon">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {DROP_EMOJIS.map((e) => (
            <Pressable
              accessibilityLabel={`Icon ${e}`}
              accessibilityState={{ selected: emoji === e }}
              key={e}
              onPress={() => setEmoji(e)}
              style={{
                alignItems: 'center',
                backgroundColor: emoji === e ? theme.soft : G.surface,
                borderColor: emoji === e ? theme.main : G.border,
                borderRadius: 14,
                borderWidth: emoji === e ? 2 : 1,
                height: 46,
                justifyContent: 'center',
                width: 46,
              }}
            >
              <Text style={{ fontFamily: F.regular, fontSize: 22 }}>{e}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="Pick a color">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {DROP_COLORS.map((c, i) => (
            <Pressable
              accessibilityLabel={c.name}
              accessibilityState={{ selected: color === i }}
              key={c.name}
              onPress={() => setColor(i)}
              style={{
                alignItems: 'center',
                backgroundColor: c.main,
                borderColor: color === i ? G.text : 'transparent',
                borderRadius: 20,
                borderWidth: 3,
                height: 40,
                justifyContent: 'center',
                width: 40,
              }}
            >
              {color === i ? <Ionicons color={G.bg} name="checkmark" size={20} /> : null}
            </Pressable>
          ))}
        </View>
      </Section>

      <Field label="Name" limit={LIMITS.title} onChangeText={setTitle} placeholder="Coffee on me ☕" value={title} />
      <Field
        label="Hint (shown before claiming)"
        limit={LIMITS.hint}
        multiline
        onChangeText={setHint}
        placeholder="Look for the red bench by the fountain"
        value={hint}
      />
      <Field
        label="Reward message (shown after claiming)"
        limit={LIMITS.message}
        multiline
        note="Revealed in the app after a claim. It's stored on Solana, so it's publicly readable: don't put real secrets here."
        onChangeText={setMessage}
        placeholder="You found it! Show this at the counter for a free cookie 🍪"
        value={message}
      />

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Field keyboardType="decimal-pad" label="SOL per person" onChangeText={setSolPerClaim} value={solPerClaim} />
        </View>
        <View style={{ flex: 1 }}>
          <Field keyboardType="number-pad" label="How many people" onChangeText={setMaxClaims} value={maxClaims} />
        </View>
      </View>

      <Section title="Claim radius">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {RADII.map((r) => (
            <Pressable
              accessibilityState={{ selected: radius === r }}
              key={r}
              onPress={() => setRadius(r)}
              style={{
                alignItems: 'center',
                backgroundColor: radius === r ? G.accent : G.surface,
                borderColor: radius === r ? G.accent : G.border,
                borderRadius: 14,
                borderWidth: 1,
                flex: 1,
                paddingVertical: 12,
              }}
            >
              <Text style={{ color: radius === r ? G.onAccent : G.text, fontFamily: radius === r ? F.bold : F.medium }}>
                {r} m
              </Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <View
        style={{
          backgroundColor: G.surface,
          borderColor: G.border,
          borderRadius: 20,
          borderWidth: 1,
          gap: 4,
          padding: 16,
        }}
      >
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
          <Ionicons color={G.accent} name="location" size={16} />
          <Text style={{ fontFamily: F.regular, color: G.textMuted, flex: 1 }}>
            {location.status === 'ready'
              ? `Hidden right where you stand (±${Math.round(location.coords.accuracy ?? 0)} m)`
              : location.status === 'denied'
                ? 'Location permission denied'
                : 'Finding your position…'}
          </Text>
          {location.status === 'loading' ? <ActivityIndicator color={G.accent} size="small" /> : null}
        </View>
        <Text style={{ fontFamily: F.regular, color: G.textMuted, marginTop: 6 }}>You lock up</Text>
        <Text style={{ color: G.text, fontSize: 24, fontFamily: F.displayBold }}>
          {Number.isFinite(total) ? +total.toFixed(9) : 0} SOL
        </Text>
        <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 12 }}>
          Plus a small refundable account deposit. Close the drop any time to get unclaimed SOL back.
        </Text>
      </View>

      {error ? (
        <View
          style={{
            backgroundColor: G.dangerSoft,
            borderColor: G.danger,
            borderRadius: 16,
            borderWidth: 1,
            padding: 14,
          }}
        >
          <Text style={{ fontFamily: F.regular, color: '#FECACA' }}>{error}</Text>
        </View>
      ) : null}

      <PrimaryButton
        disabled={!valid || create.isPending}
        icon="sparkles"
        label={create.isPending ? 'Waiting for wallet…' : 'Hide drop'}
        onPress={async () => {
          if (location.status !== 'ready') return
          setError(null)
          try {
            await create.mutateAsync({
              color,
              emoji,
              hint,
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              maxClaims: claims,
              radiusM: radius,
              rewardMessage: message,
              solPerClaim: sol,
              title,
            })
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
            router.back()
          } catch (e) {
            setError(e instanceof Error ? e.message : String(e))
          }
        }}
      />
    </ScrollView>
  )
}

function Section({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: G.text, fontSize: 15, fontFamily: F.bold }}>{title}</Text>
      {children}
    </View>
  )
}

function Field({
  keyboardType,
  label,
  limit,
  multiline,
  note,
  onChangeText,
  placeholder,
  value,
}: {
  keyboardType?: 'decimal-pad' | 'number-pad'
  label: string
  limit?: number
  multiline?: boolean
  note?: string
  onChangeText(v: string): void
  placeholder?: string
  value: string
}) {
  const used = utf8Length(value.trim())
  const over = limit !== undefined && used > limit
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: G.text, fontSize: 15, fontFamily: F.bold }}>{label}</Text>
        {limit !== undefined ? (
          <Text style={{ fontFamily: F.regular, color: over ? G.danger : G.textMuted, fontSize: 12 }}>
            {used}/{limit}
          </Text>
        ) : null}
      </View>
      <TextInput
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#4B6B5C"
        style={{
          backgroundColor: G.surface,
          borderColor: over ? G.danger : G.border,
          borderRadius: 14,
          borderWidth: 1,
          color: G.text,
          fontSize: 16,
          minHeight: multiline ? 72 : undefined,
          paddingHorizontal: 14,
          paddingVertical: 12,
          textAlignVertical: multiline ? 'top' : 'center',
        }}
        value={value}
      />
      {note ? <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 12 }}>{note}</Text> : null}
    </View>
  )
}
