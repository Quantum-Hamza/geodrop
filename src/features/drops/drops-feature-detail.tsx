import Ionicons from '@expo/vector-icons/Ionicons'
import type { Address } from '@solana/kit'
import { getBase64Encoder } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Crypto from 'expo-crypto'
import * as Haptics from 'expo-haptics'
import { useRef, useState } from 'react'
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native'

import { DropsFeatureCelebration } from '@/features/drops/drops-feature-celebration'
import { PrimaryButton } from '@/features/drops/ui/drops-ui-button'
import { bearingDegrees, distanceMeters, formatDistance, fromE6 } from '@/features/drops/data-access/geo'
import { useClaimDrop, useCloseDrop } from '@/features/drops/data-access/use-drop-mutations'
import { useDrops, useMyClaim } from '@/features/drops/data-access/use-drops'
import { useLocation } from '@/features/drops/data-access/use-location'
import { compassPoint, dropColor, dropEmoji, F, G } from '@/features/drops/ui/drop-theme'
import { DropsUiCompass } from '@/features/drops/ui/drops-ui-compass'
import { ClaimsBar, DropsUiCode } from '@/features/drops/ui/drops-ui-radar'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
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
  const [celebrate, setCelebrate] = useState<{ signature: string | null } | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!drop) {
    return (
      <View style={{ alignItems: 'center', backgroundColor: G.bg, flex: 1, justifyContent: 'center' }}>
        {drops.isLoading ? (
          <ActivityIndicator color={G.accent} />
        ) : (
          <Text style={{ fontFamily: F.regular, color: G.textMuted }}>This drop is gone (its creator closed it).</Text>
        )}
      </View>
    )
  }

  const color = dropColor(drop.color)
  const at = { latitude: fromE6(drop.latE6), longitude: fromE6(drop.lngE6) }
  const me = location.status === 'ready' ? location.coords : null
  const distance = me ? distanceMeters(me, at) : null
  const bearing = me ? bearingDegrees(me, at) : null
  const inRange = distance !== null && distance <= drop.radiusM
  const empty = drop.claimed >= drop.maxClaims
  const sol = Number(drop.amountPerClaim) / 1e9
  const isCreator = wallet.account?.address === drop.creator
  const alreadyClaimed = !!myClaim.data

  if (celebrate) {
    return (
      <DropsFeatureCelebration
        emoji={dropEmoji(drop.emoji)}
        message={drop.rewardMessage}
        onDone={() => setCelebrate(null)}
        dropAddress={address}
        signature={celebrate.signature}
        sol={sol}
        title={drop.title}
      />
    )
  }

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
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
      setPhoto(null)
      setCelebrate({ signature: sig })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined)
    }
  }

  return (
    <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 48 }} style={{ backgroundColor: G.bg, flex: 1 }}>
      {/* Banner */}
      <View style={{ alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: 12 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: color.soft,
            borderRadius: 24,
            height: 88,
            justifyContent: 'center',
            width: 88,
          }}
        >
          <Text style={{ fontFamily: F.regular, fontSize: 46 }}>{dropEmoji(drop.emoji)}</Text>
        </View>
        <Text style={{ color: G.text, fontSize: 24, fontFamily: F.displayBold, textAlign: 'center' }}>
          {drop.title || 'Untitled drop'}
        </Text>
        <DropsUiCode address={drop.address} />
        <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 15 }}>
          {sol} SOL for each person who finds it
        </Text>
        <DropCreator creator={drop.creator} />
      </View>

      <View style={{ gap: 16, paddingHorizontal: 16 }}>
        {drop.hint ? (
          <Panel>
            <Label icon="bulb-outline" text="Hint" />
            <Text style={{ fontFamily: F.regular, color: G.text, fontSize: 16, lineHeight: 23 }}>{drop.hint}</Text>
          </Panel>
        ) : null}

        {/* Distance */}
        <Panel
          style={{ alignItems: 'center', borderColor: inRange ? G.accent : G.border, gap: 12, paddingVertical: 22 }}
        >
          {bearing !== null ? (
            <DropsUiCompass
              bearing={bearing}
              color={color.main}
              heading={location.status === 'ready' ? location.heading : null}
              inRange={inRange}
            />
          ) : null}
          <Text
            style={{
              color: inRange ? G.accent : G.text,
              fontFamily: F.displayBold,
              fontSize: 36,
            }}
          >
            {distance === null ? '…' : inRange ? 'You’re here' : formatDistance(distance)}
          </Text>
          <Text style={{ fontFamily: F.regular, color: G.textMuted }}>
            {inRange
              ? 'Inside the drop zone'
              : bearing !== null
                ? `Head ${compassPoint(bearing)} · claim within ${drop.radiusM} m`
                : `Claim within ${drop.radiusM} m`}
          </Text>
          {!inRange ? (
            <Pressable
              onPress={() =>
                Linking.openURL(
                  `geo:${at.latitude},${at.longitude}?q=${at.latitude},${at.longitude}(${encodeURIComponent(drop.title || 'Geodrop')})`,
                )
              }
              style={{ alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 4 }}
            >
              <Ionicons color={G.accent} name="navigate" size={16} />
              <Text style={{ color: G.accent, fontFamily: F.semibold }}>Directions</Text>
            </Pressable>
          ) : null}
        </Panel>

        <Panel>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label icon="people-outline" text="Claims" />
            <Text style={{ fontFamily: F.regular, color: G.textMuted }}>
              {drop.maxClaims - drop.claimed} of {drop.maxClaims} left
            </Text>
          </View>
          <ClaimsBar claimed={drop.claimed} color={color.main} max={drop.maxClaims} />
        </Panel>

        {/* Claim area */}
        {!wallet.account ? (
          <PrimaryButton icon="wallet" label="Connect wallet to claim" onPress={() => void wallet.connect()} />
        ) : alreadyClaimed ? (
          <Panel>
            <Label icon="checkmark-done" text="You claimed this drop" />
            {drop.rewardMessage ? (
              <Text style={{ fontFamily: F.regular, color: G.text, fontSize: 16, lineHeight: 22 }}>
                {drop.rewardMessage}
              </Text>
            ) : (
              <Text style={{ fontFamily: F.regular, color: G.textMuted }}>Nice find.</Text>
            )}
          </Panel>
        ) : empty ? (
          <Notice icon="close-circle-outline" text="This drop has been fully claimed." />
        ) : (
          <View style={{ gap: 12 }}>
            {photo ? (
              <View style={{ gap: 8 }}>
                <Image source={{ uri: photo.uri }} style={{ borderRadius: 20, height: 200, width: '100%' }} />
                <Pressable onPress={() => setCamera(true)} style={{ alignSelf: 'center', padding: 6 }}>
                  <Text style={{ fontFamily: F.regular, color: G.textMuted }}>Retake photo</Text>
                </Pressable>
              </View>
            ) : null}
            {!photo ? (
              <PrimaryButton
                disabled={!inRange}
                icon="camera"
                label={inRange ? 'Take proof photo' : 'Get closer to claim'}
                onPress={() => setCamera(true)}
              />
            ) : (
              <PrimaryButton
                disabled={!inRange || claim.isPending}
                icon="sparkles"
                label={claim.isPending ? 'Waiting for wallet…' : `Claim ${sol} SOL`}
                onPress={() => void submitClaim()}
              />
            )}
            <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 12, textAlign: 'center' }}>
              Your photo stays on your phone. Only its fingerprint (SHA-256) is recorded on Solana.
            </Text>
          </View>
        )}

        {error ? <Notice danger icon="alert-circle" text={error} /> : null}

        <Panel>
          <Label icon="finger-print-outline" text="Drop ID" />
          <Text selectable style={{ color: G.text, fontFamily: F.medium, fontSize: 13, lineHeight: 19 }}>
            {drop.address}
          </Text>
          <Text style={{ color: G.textMuted, fontFamily: F.regular, fontSize: 12, lineHeight: 17 }}>
            Every drop has a unique on-chain address tied to its creator. Look-alike drops always have a different ID
            and creator.
          </Text>
          <Pressable
            onPress={() => Linking.openURL(`https://explorer.solana.com/address/${drop.address}?cluster=devnet`)}
            style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}
          >
            <Ionicons color={G.accent} name="open-outline" size={15} />
            <Text style={{ color: G.accent, fontFamily: F.medium }}>Verify on Solana Explorer</Text>
          </Pressable>
        </Panel>

        {isCreator ? (
          <Panel>
            <Label icon="person-circle-outline" text="Your drop" />
            {drop.rewardMessage ? (
              <Text style={{ fontFamily: F.regular, color: G.textMuted }}>
                Message after claiming: {drop.rewardMessage}
              </Text>
            ) : null}
            <Pressable
              disabled={close.isPending}
              onPress={async () => {
                setError(null)
                try {
                  await close.mutateAsync(address)
                } catch (e) {
                  setError(e instanceof Error ? e.message : String(e))
                }
              }}
              style={{ alignItems: 'center', borderColor: '#5B2A2C', borderRadius: 12, borderWidth: 1, padding: 11 }}
            >
              <Text style={{ color: G.danger, fontFamily: F.medium, fontSize: 14 }}>
                {close.isPending ? 'Closing…' : 'Close drop and get unclaimed SOL back'}
              </Text>
            </Pressable>
          </Panel>
        ) : null}
      </View>
    </ScrollView>
  )
}

/** Creator's .skr name and Seeker Genesis Token badge (looked up on mainnet). */
function DropCreator({ creator }: { creator: Address }) {
  const { data: skr } = useGetPrimarySkrDomain(creator)
  const { data: isSeeker } = useHasSeekerGenesisToken(creator)
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8, marginTop: 6 }}>
      <Text style={{ fontFamily: F.regular, color: G.textMuted }}>hidden by {skr ?? ellipsify(creator, 4)}</Text>
      {isSeeker ? (
        <View
          style={{
            alignItems: 'center',
            backgroundColor: '#052E16',
            borderRadius: 999,
            flexDirection: 'row',
            gap: 4,
            paddingHorizontal: 8,
            paddingVertical: 2,
          }}
        >
          <Ionicons color={G.accent} name="shield-checkmark" size={12} />
          <Text style={{ color: G.accent, fontSize: 12, fontFamily: F.bold }}>Seeker</Text>
        </View>
      ) : null}
    </View>
  )
}

function Panel({ children, style }: { children: React.ReactNode; style?: object }) {
  return (
    <View
      style={[
        { backgroundColor: G.surface, borderColor: G.border, borderRadius: 16, borderWidth: 1, gap: 10, padding: 16 },
        style,
      ]}
    >
      {children}
    </View>
  )
}

function Label({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
      <Ionicons color={G.textMuted} name={icon} size={15} />
      <Text style={{ color: G.textMuted, fontSize: 13, fontFamily: F.medium }}>{text}</Text>
    </View>
  )
}

function Notice({ danger, icon, text }: { danger?: boolean; icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: danger ? G.dangerSoft : G.surface,
        borderColor: danger ? G.danger : G.border,
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 10,
        padding: 14,
      }}
    >
      <Ionicons color={danger ? G.danger : G.textMuted} name={icon} size={22} />
      <Text style={{ fontFamily: F.regular, color: danger ? '#FECACA' : G.text, flex: 1 }}>{text}</Text>
    </View>
  )
}

function ProofCamera({ onCancel, onPhoto }: { onCancel(): void; onPhoto(p: Photo): void }) {
  const [permission, requestPermission] = useCameraPermissions()
  const ref = useRef<CameraView>(null)
  const [busy, setBusy] = useState(false)

  if (!permission) return <View style={{ backgroundColor: 'black', flex: 1 }} />
  if (!permission.granted) {
    return (
      <View
        style={{ alignItems: 'center', backgroundColor: G.bg, flex: 1, gap: 16, justifyContent: 'center', padding: 32 }}
      >
        <Ionicons color={G.textMuted} name="camera-outline" size={40} />
        <Text style={{ fontFamily: F.regular, color: G.text, textAlign: 'center' }}>
          Take a photo at the spot as proof you were there. Only its fingerprint goes on-chain; the photo stays on your
          phone.
        </Text>
        <PrimaryButton label="Allow camera" onPress={() => void requestPermission()} />
        <Pressable onPress={onCancel}>
          <Text style={{ fontFamily: F.regular, color: G.textMuted }}>Cancel</Text>
        </Pressable>
      </View>
    )
  }

  return (
    <View style={{ backgroundColor: 'black', flex: 1 }}>
      <CameraView facing="back" ref={ref} style={{ flex: 1 }} />
      <View
        style={{
          alignItems: 'center',
          bottom: 40,
          flexDirection: 'row',
          justifyContent: 'space-around',
          left: 0,
          position: 'absolute',
          right: 0,
        }}
      >
        <Pressable onPress={onCancel} style={{ padding: 16 }}>
          <Text style={{ fontFamily: F.regular, color: 'white', fontSize: 16 }}>Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Take photo"
          disabled={busy}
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
          style={{
            alignItems: 'center',
            backgroundColor: busy ? '#666' : 'white',
            borderColor: 'rgba(255,255,255,0.35)',
            borderRadius: 40,
            borderWidth: 5,
            height: 80,
            justifyContent: 'center',
            width: 80,
          }}
        >
          {busy ? <ActivityIndicator color={G.bg} /> : null}
        </Pressable>
        <View style={{ width: 64 }} />
      </View>
    </View>
  )
}
