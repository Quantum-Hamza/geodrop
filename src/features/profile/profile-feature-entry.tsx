import Ionicons from '@expo/vector-icons/Ionicons'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import Constants from 'expo-constants'
import { type Href, useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useDrops, useMyClaims } from '@/features/drops/data-access/use-drops'
import { F, G } from '@/features/drops/ui/drop-theme'
import { PrimaryButton } from '@/features/drops/ui/drops-ui-button'
import { NearbyFeatureToggle } from '@/features/nearby/nearby-feature-toggle'
import { useGetBalance } from '@/features/wallet/data-access/use-get-balance'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import packageJson from '../../../package.json'

export function ProfileFeatureEntry() {
  const router = useRouter()
  const wallet = useMobileWallet()
  const { cluster } = useAppCluster()
  const account = wallet.account

  return (
    <ScrollView
      contentContainerStyle={{ gap: 16, paddingBottom: 40, paddingHorizontal: 16, paddingTop: 4 }}
      style={{ backgroundColor: G.bg, flex: 1 }}
    >
      {account ? (
        <ConnectedCard address={account.address} label={account.label} onDisconnect={() => wallet.disconnect()} />
      ) : (
        <View style={card}>
          <Text style={{ color: G.text, fontSize: 18, fontFamily: F.semibold }}>Connect your wallet</Text>
          <Text style={{ fontFamily: F.regular, color: G.textMuted, lineHeight: 20 }}>
            Geodrop uses Mobile Wallet Adapter. Your keys stay in your wallet app; Geodrop only asks it to sign.
          </Text>
          <PrimaryButton icon="wallet-outline" label="Connect wallet" onPress={() => void wallet.connect()} />
        </View>
      )}

      {account ? <Stats address={account.address} /> : null}

      <NearbyFeatureToggle />

      <View style={{ ...card, gap: 0, padding: 0 }}>
        <Row
          href="/profile/network"
          icon="server-outline"
          label="Network"
          value={cluster.label ?? cluster.id.replace('solana:', '')}
        />
        <Row href="/profile/activity" icon="time-outline" label="Transaction history" />
        <Row href="/profile/wallet-test" icon="key-outline" label="Wallet test" value="Sign & send" />
        <Row href="/profile/about" icon="shield-checkmark-outline" label="Privacy & how it works" last />
      </View>

      <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 12, textAlign: 'center' }}>
        {Constants.expoConfig?.name ?? 'Geodrop'} {packageJson.version} · Built for Solana Seeker
      </Text>
    </ScrollView>
  )

  function Row({
    href,
    icon,
    label,
    last,
    value,
  }: {
    href: Href
    icon: keyof typeof Ionicons.glyphMap
    label: string
    last?: boolean
    value?: string
  }) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(href)}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: pressed ? G.surfaceHigh : 'transparent',
          borderBottomColor: G.border,
          borderBottomWidth: last ? 0 : 1,
          flexDirection: 'row',
          gap: 12,
          paddingHorizontal: 16,
          paddingVertical: 15,
        })}
      >
        <Ionicons color={G.textMuted} name={icon} size={19} />
        <Text style={{ fontFamily: F.regular, color: G.text, flex: 1, fontSize: 15 }}>{label}</Text>
        {value ? <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 14 }}>{value}</Text> : null}
        <Ionicons color={G.textMuted} name="chevron-forward" size={16} />
      </Pressable>
    )
  }
}

function ConnectedCard({
  address,
  label,
  onDisconnect,
}: {
  address: Parameters<typeof useGetBalance>[0]
  label?: string
  onDisconnect(): Promise<void>
}) {
  const balance = useGetBalance(address)
  // Refresh whenever Profile comes into view, so it reflects drops just created or claimed.
  const refetchBalance = balance.refetch
  useFocusEffect(
    useCallback(() => {
      void refetchBalance()
    }, [refetchBalance]),
  )
  const { data: skr } = useGetPrimarySkrDomain(address)
  const { data: isSeeker, isLoading: seekerLoading } = useHasSeekerGenesisToken(address)
  const [busy, setBusy] = useState(false)
  const lamports = balance.data?.value
  const sol = lamports !== undefined ? Number(lamports) / 1e9 : null

  return (
    <View style={card}>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: G.surfaceHigh,
            borderRadius: 24,
            height: 48,
            justifyContent: 'center',
            width: 48,
          }}
        >
          <Text style={{ color: G.accent, fontSize: 18, fontFamily: F.bold }}>
            {(skr ?? address).slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ color: G.text, fontSize: 17, fontFamily: F.semibold }}>
            {skr ?? ellipsify(address, 4)}
          </Text>
          <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 13 }}>
            {label ?? 'Mobile wallet'}
            {skr ? ` · ${ellipsify(address, 4)}` : ''}
          </Text>
        </View>
        <Pressable
          accessibilityLabel="Disconnect wallet"
          disabled={busy}
          hitSlop={10}
          onPress={async () => {
            setBusy(true)
            try {
              await onDisconnect()
            } finally {
              setBusy(false)
            }
          }}
        >
          <Ionicons color={G.textMuted} name="log-out-outline" size={22} />
        </Pressable>
      </View>

      <View style={{ borderTopColor: G.border, borderTopWidth: 1, gap: 2, paddingTop: 14 }}>
        <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 13 }}>Balance</Text>
        <Text style={{ color: G.text, fontSize: 28, fontFamily: F.displayBold }}>
          {sol === null ? (balance.isError ? 'Unavailable' : '…') : `${+sol.toFixed(4)} SOL`}
        </Text>
      </View>

      <View
        style={{
          alignItems: 'center',
          backgroundColor: isSeeker ? '#0F2A22' : G.surfaceHigh,
          borderRadius: 12,
          flexDirection: 'row',
          gap: 10,
          padding: 12,
        }}
      >
        <Ionicons
          color={isSeeker ? G.accent : G.textMuted}
          name={isSeeker ? 'shield-checkmark' : 'phone-portrait-outline'}
          size={20}
        />
        <View style={{ flex: 1 }}>
          <Text style={{ color: isSeeker ? G.accent : G.text, fontFamily: F.semibold }}>
            {seekerLoading ? 'Checking Seeker status…' : isSeeker ? 'Seeker verified' : 'Not a Seeker wallet'}
          </Text>
          <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 12, lineHeight: 17 }}>
            {isSeeker
              ? 'Holds a Seeker Genesis Token. Your drops show a Seeker badge.'
              : 'Wallets holding a Seeker Genesis Token get a verified badge on their drops.'}
          </Text>
        </View>
      </View>
    </View>
  )
}

function Stats({ address }: { address: Parameters<typeof useMyClaims>[0] }) {
  const drops = useDrops()
  const claims = useMyClaims(address)
  const hidden = (drops.data ?? []).filter((d) => d.creator === address)
  const byAddress = new Map((drops.data ?? []).map((d) => [d.address, d]))
  const found = claims.data ?? []
  const solFound = found.reduce((sum, c) => sum + Number(byAddress.get(c.drop)?.amountPerClaim ?? 0n) / 1e9, 0)

  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Stat label="Hidden" value={String(hidden.length)} />
      <Stat label="Found" value={String(found.length)} />
      <Stat label="SOL found" value={String(+solFound.toFixed(4))} />
    </View>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ ...card, flex: 1, gap: 2, padding: 14 }}>
      <Text style={{ color: G.text, fontSize: 20, fontFamily: F.displayBold }}>{value}</Text>
      <Text style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 12 }}>{label}</Text>
    </View>
  )
}

const card = {
  backgroundColor: G.surface,
  borderColor: G.border,
  borderRadius: 16,
  borderWidth: 1,
  gap: 14,
  padding: 16,
} as const
