import Ionicons from '@expo/vector-icons/Ionicons'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { Input } from 'heroui-native/input'
import { Spinner } from 'heroui-native/spinner'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { useCreateDrop } from '@/features/drops/data-access/use-drop-mutations'
import { useLocation } from '@/features/drops/data-access/use-location'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

const RADII = [25, 50, 100, 250]

export function DropsFeatureCreate() {
  const router = useRouter()
  const wallet = useMobileWallet()
  const location = useLocation()
  const create = useCreateDrop()

  const [title, setTitle] = useState('')
  const [solPerClaim, setSolPerClaim] = useState('0.01')
  const [maxClaims, setMaxClaims] = useState('5')
  const [radius, setRadius] = useState(50)
  const [error, setError] = useState<string | null>(null)

  const sol = Number(solPerClaim.replace(',', '.'))
  const claims = Math.floor(Number(maxClaims))
  const total = sol * claims
  const valid =
    title.trim().length > 0 &&
    new TextEncoder().encode(title.trim()).length <= 32 &&
    sol > 0 &&
    claims >= 1 &&
    claims <= 1000 &&
    location.status === 'ready'

  if (!wallet.account) {
    return (
      <View className="flex-1 justify-center gap-4 bg-white px-6 dark:bg-black">
        <Text className="text-center text-neutral-500">Connect a wallet to fund a drop.</Text>
        <WalletUiConnectButton connect={wallet.connect} size="lg">
          Connect Wallet
        </WalletUiConnectButton>
      </View>
    )
  }

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-black"
      contentContainerClassName="gap-5 px-4 pb-10 pt-2"
      keyboardShouldPersistTaps="handled"
    >
      <Card className="flex-row items-center gap-3 p-4">
        <Ionicons color="#208AEF" name="location" size={24} />
        <View className="flex-1">
          <Card.Title>Dropping at your current spot</Card.Title>
          <Card.Description>
            {location.status === 'ready'
              ? `${location.coords.latitude.toFixed(5)}, ${location.coords.longitude.toFixed(5)} (±${Math.round(location.coords.accuracy ?? 0)} m)`
              : location.status === 'denied'
                ? 'Location permission denied'
                : 'Finding your position…'}
          </Card.Description>
        </View>
        {location.status === 'loading' ? <Spinner size="sm" /> : null}
      </Card>

      <Field label="Name (shown to hunters)">
        <Input maxLength={32} onChangeText={setTitle} placeholder="Coffee on me ☕" value={title} />
      </Field>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Field label="SOL per claim">
            <Input keyboardType="decimal-pad" onChangeText={setSolPerClaim} value={solPerClaim} />
          </Field>
        </View>
        <View className="flex-1">
          <Field label="Number of claims">
            <Input keyboardType="number-pad" onChangeText={setMaxClaims} value={maxClaims} />
          </Field>
        </View>
      </View>
      <Field label="Claim radius">
        <View className="flex-row gap-2">
          {RADII.map((r) => (
            <Pressable
              accessibilityState={{ selected: radius === r }}
              className={`flex-1 items-center rounded-xl border py-3 ${radius === r ? 'border-blue-500 bg-blue-500' : 'border-neutral-300 dark:border-neutral-700'}`}
              key={r}
              onPress={() => setRadius(r)}
            >
              <Text className={radius === r ? 'font-bold text-white' : 'text-neutral-700 dark:text-neutral-300'}>
                {r} m
              </Text>
            </Pressable>
          ))}
        </View>
      </Field>

      <View className="rounded-2xl bg-neutral-100 p-4 dark:bg-neutral-900">
        <Text className="text-neutral-500">You lock up</Text>
        <Text className="text-2xl font-bold text-neutral-900 dark:text-neutral-50">
          {Number.isFinite(total) ? +total.toFixed(9) : 0} SOL
        </Text>
        <Text className="text-xs text-neutral-500">
          Plus a small refundable deposit for the drop's account. Close the drop any time to get unclaimed SOL back.
        </Text>
      </View>

      {error ? <Text className="text-red-500">{error}</Text> : null}

      <Button
        isDisabled={!valid || create.isPending}
        size="lg"
        onPress={async () => {
          if (location.status !== 'ready') return
          setError(null)
          try {
            await create.mutateAsync({
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              maxClaims: claims,
              radiusM: radius,
              solPerClaim: sol,
              title,
            })
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
            router.back()
          } catch (e) {
            setError(e instanceof Error ? e.message : String(e))
          }
        }}
      >
        {create.isPending ? 'Waiting for wallet…' : 'Create drop'}
      </Button>
    </ScrollView>
  )
}

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{label}</Text>
      {children}
    </View>
  )
}
