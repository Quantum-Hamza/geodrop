import Ionicons from '@expo/vector-icons/Ionicons'
import type { Address } from '@solana/kit'
import { getBase64Encoder } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Crypto from 'expo-crypto'
import * as Haptics from 'expo-haptics'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { Spinner } from 'heroui-native/spinner'
import { useRef, useState } from 'react'
import { Image, Linking, ScrollView, Text, View } from 'react-native'

import { distanceMeters, formatDistance, fromE6 } from '@/features/drops/data-access/geo'
import { useClaimDrop, useCloseDrop } from '@/features/drops/data-access/use-drop-mutations'
import { useDrops, useMyClaim } from '@/features/drops/data-access/use-drops'
import { useLocation } from '@/features/drops/data-access/use-location'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { ellipsify } from '@/features/wallet/util/ellipsify'

type Photo = { uri: string; hash: Uint8Array }

export function DropsFeatureDetail({ address }: { address: Address }) {
  const wallet = useMobileWallet()
  const drops = useDrops()
  const location = useLocation()
  const drop = drops.data?.find((d) => d.address === address)
  const myClaim = useMyClaim(address, wallet.account?.address)
  const claim = useClaimDrop()
  const close = useCloseDrop()

  const [camera, setCamera] = useState(false)
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [signature, setSignature] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!drop) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-black">
        {drops.isLoading ? <Spinner /> : <Text className="text-neutral-500">Drop not found (it may be closed).</Text>}
      </View>
    )
  }

  const at = { latitude: fromE6(drop.latE6), longitude: fromE6(drop.lngE6) }
  const me = location.status === 'ready' ? location.coords : null
  const distance = me ? distanceMeters(me, at) : null
  const inRange = distance !== null && distance <= drop.radiusM
  const empty = drop.claimed >= drop.maxClaims
  const sol = Number(drop.amountPerClaim) / 1e9
  const isCreator = wallet.account?.address === drop.creator
  const alreadyClaimed = !!myClaim.data

  if (camera) {
    return (
      <ProofCamera
        onCancel={() => setCamera(false)}
        onPhoto={(p) => {
          setPhoto(p)
          setCamera(false)
        }}
      />
    )
  }

  async function submitClaim() {
    if (!me || !photo) return
    setError(null)
    try {
      const sig = await claim.mutateAsync({
        drop: address,
        latitude: me.latitude,
        longitude: me.longitude,
        photoHash: photo.hash,
      })
      setSignature(sig)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined)
    }
  }

  return (
    <ScrollView className="flex-1 bg-white dark:bg-black" contentContainerClassName="gap-4 px-4 pb-10 pt-2">
      <Card className="gap-2 p-5">
        <Card.Title className="text-2xl font-bold">{drop.title || 'Untitled drop'}</Card.Title>
        <Text className="text-3xl font-extrabold text-green-500">{sol} SOL</Text>
        <Card.Description>
          per claim · {drop.maxClaims - drop.claimed} of {drop.maxClaims} left · {drop.radiusM} m radius
        </Card.Description>
        <DropCreator creator={drop.creator} />
      </Card>

      <View className="items-center gap-1 rounded-2xl bg-neutral-100 p-5 dark:bg-neutral-900">
        <Text className="text-sm text-neutral-500">You are</Text>
        <Text
          className={`text-4xl font-extrabold ${inRange ? 'text-yellow-500' : 'text-neutral-900 dark:text-neutral-50'}`}
        >
          {distance === null ? '…' : inRange ? 'Here!' : formatDistance(distance)}
        </Text>
        <Text className="text-sm text-neutral-500">
          {inRange ? 'You are inside the drop zone' : `Get within ${drop.radiusM} m to claim`}
        </Text>
      </View>

      <Button
        variant="outline"
        onPress={() =>
          Linking.openURL(`geo:${at.latitude},${at.longitude}?q=${at.latitude},${at.longitude}(${encodeURIComponent(drop.title || 'Geodrop')})`)
        }
      >
        <View className="flex-row items-center gap-2">
          <Ionicons color="#208AEF" name="navigate-outline" size={18} />
          <Button.Label>Directions</Button.Label>
        </View>
      </Button>

      {signature ? (
        <Card className="items-center gap-2 p-6">
          <Ionicons color="#22C55E" name="checkmark-circle" size={56} />
          <Card.Title className="text-xl font-bold">Claimed {sol} SOL!</Card.Title>
          <Card.Description className="text-center">Your proof photo's fingerprint is now on-chain.</Card.Description>
          <Button
            variant="ghost"
            onPress={() => Linking.openURL(`https://explorer.solana.com/tx/${signature}?cluster=devnet`)}
          >
            View transaction
          </Button>
        </Card>
      ) : !wallet.account ? (
        <WalletUiConnectButton connect={wallet.connect} size="lg">
          Connect wallet to claim
        </WalletUiConnectButton>
      ) : alreadyClaimed ? (
        <Notice icon="checkmark-done" text="You already claimed this drop." />
      ) : empty ? (
        <Notice icon="close-circle-outline" text="This drop is empty: every claim has been taken." />
      ) : (
        <View className="gap-3">
          {photo ? (
            <View className="items-center gap-2">
              <Image className="h-48 w-full rounded-2xl" resizeMode="cover" source={{ uri: photo.uri }} />
              <Button size="sm" variant="ghost" onPress={() => setCamera(true)}>
                Retake photo
              </Button>
            </View>
          ) : null}
          {!photo ? (
            <Button isDisabled={!inRange} onPress={() => setCamera(true)} size="lg">
              <View className="flex-row items-center gap-2">
                <Ionicons color="white" name="camera-outline" size={20} />
                <Button.Label>{inRange ? 'Take proof photo' : 'Get closer to claim'}</Button.Label>
              </View>
            </Button>
          ) : (
            <Button isDisabled={!inRange || claim.isPending} onPress={submitClaim} size="lg">
              {claim.isPending ? 'Waiting for wallet…' : `Claim ${sol} SOL`}
            </Button>
          )}
        </View>
      )}

      {error ? <Notice danger icon="alert-circle-outline" text={error} /> : null}

      {isCreator ? (
        <View className="mt-4 gap-2">
          <Text className="text-sm text-neutral-500">You created this drop.</Text>
          <Button
            isDisabled={close.isPending}
            variant="danger-soft"
            onPress={async () => {
              setError(null)
              try {
                await close.mutateAsync(address)
              } catch (e) {
                setError(e instanceof Error ? e.message : String(e))
              }
            }}
          >
            {close.isPending ? 'Closing…' : 'Close drop and reclaim SOL'}
          </Button>
        </View>
      ) : null}
    </ScrollView>
  )
}

/** Creator's .skr name and Seeker Genesis Token badge (looked up on mainnet). */
function DropCreator({ creator }: { creator: Address }) {
  const { data: skr } = useGetPrimarySkrDomain(creator)
  const { data: isSeeker } = useHasSeekerGenesisToken(creator)
  return (
    <View className="flex-row flex-wrap items-center gap-2">
      <Card.Description>Dropped by {skr ?? ellipsify(creator, 4)}</Card.Description>
      {isSeeker ? (
        <View className="flex-row items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 dark:bg-green-950">
          <Ionicons color="#22C55E" name="shield-checkmark" size={12} />
          <Text className="text-xs font-semibold text-green-700 dark:text-green-300">Seeker</Text>
        </View>
      ) : null}
    </View>
  )
}

function Notice({ danger, icon, text }: { danger?: boolean; icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View
      className={`flex-row items-center gap-3 rounded-2xl p-4 ${danger ? 'bg-red-100 dark:bg-red-950' : 'bg-neutral-100 dark:bg-neutral-900'}`}
    >
      <Ionicons color={danger ? '#EF4444' : '#6B7280'} name={icon} size={22} />
      <Text className={`flex-1 ${danger ? 'text-red-600 dark:text-red-300' : 'text-neutral-700 dark:text-neutral-300'}`}>
        {text}
      </Text>
    </View>
  )
}

function ProofCamera({ onCancel, onPhoto }: { onCancel(): void; onPhoto(p: Photo): void }) {
  const [permission, requestPermission] = useCameraPermissions()
  const ref = useRef<CameraView>(null)
  const [busy, setBusy] = useState(false)

  if (!permission) return <View className="flex-1 bg-black" />
  if (!permission.granted) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-white px-8 dark:bg-black">
        <Text className="text-center text-neutral-700 dark:text-neutral-300">
          A proof photo is taken at the spot. Its fingerprint (SHA-256) is stored on-chain with your claim.
        </Text>
        <Button onPress={requestPermission}>Allow camera</Button>
        <Button variant="ghost" onPress={onCancel}>
          Cancel
        </Button>
      </View>
    )
  }

  return (
    <View className="flex-1 bg-black">
      <CameraView facing="back" ref={ref} style={{ flex: 1 }} />
      <View className="absolute bottom-10 left-0 right-0 flex-row items-center justify-around">
        <Button variant="ghost" onPress={onCancel}>
          <Button.Label className="text-white">Cancel</Button.Label>
        </Button>
        <Button
          isDisabled={busy}
          size="lg"
          onPress={async () => {
            if (!ref.current) return
            setBusy(true)
            try {
              const pic = await ref.current.takePictureAsync({ base64: true, quality: 0.5 })
              if (!pic?.base64) throw new Error('No image data')
              const bytes = new Uint8Array(getBase64Encoder().encode(pic.base64))
              const hash = new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes))
              onPhoto({ hash, uri: pic.uri })
            } finally {
              setBusy(false)
            }
          }}
        >
          {busy ? 'Saving…' : 'Snap'}
        </Button>
      </View>
    </View>
  )
}
