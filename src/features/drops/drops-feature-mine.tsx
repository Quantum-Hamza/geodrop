import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'

import { useDrops, useMyClaims } from '@/features/drops/data-access/use-drops'
import { dropColor, dropEmoji, F, G } from '@/features/drops/ui/drop-theme'
import { PrimaryButton } from '@/features/drops/ui/drops-ui-button'
import { ClaimsBar, DropsUiCode } from '@/features/drops/ui/drops-ui-radar'

type TabKey = 'hidden' | 'found'

export function DropsFeatureMine() {
  const router = useRouter()
  const wallet = useMobileWallet()
  const drops = useDrops()
  const claims = useMyClaims(wallet.account?.address)
  const [tab, setTab] = useState<TabKey>('hidden')

  if (!wallet.account) {
    return (
      <View style={{ backgroundColor: G.bg, flex: 1, gap: 14, justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: G.text, fontSize: 20, fontFamily: F.display, textAlign: 'center' }}>Your drops</Text>
        <Text style={{ fontFamily: F.regular, color: G.textMuted, textAlign: 'center' }}>
          Connect your wallet to see the drops you have hidden and the ones you have found.
        </Text>
        <PrimaryButton icon="wallet-outline" label="Connect wallet" onPress={() => void wallet.connect()} />
      </View>
    )
  }

  const me = wallet.account.address
  const hidden = (drops.data ?? []).filter((d) => d.creator === me)
  const byAddress = new Map((drops.data ?? []).map((d) => [d.address, d]))
  const found = claims.data ?? []
  const open = (address: string) => router.push({ params: { address }, pathname: '/radar/[address]' })

  return (
    <ScrollView
      contentContainerStyle={{ gap: 12, paddingBottom: 40, paddingHorizontal: 16, paddingTop: 4 }}
      refreshControl={
        <RefreshControl
          colors={[G.accent]}
          onRefresh={() => {
            void drops.refetch()
            void claims.refetch()
          }}
          refreshing={drops.isRefetching || claims.isRefetching}
        />
      }
      style={{ backgroundColor: G.bg, flex: 1 }}
    >
      <Segmented<TabKey>
        onChange={setTab}
        options={[
          { key: 'hidden', label: `Hidden (${hidden.length})` },
          { key: 'found', label: `Found (${found.length})` },
        ]}
        value={tab}
      />

      {tab === 'hidden' ? (
        drops.isLoading ? (
          <ActivityIndicator color={G.accent} />
        ) : hidden.length === 0 ? (
          <Empty
            action={<PrimaryButton icon="add" label="Hide a drop" onPress={() => router.push('/radar/create')} />}
            text="Drops you hide show up here, with how many people have found them."
            title="No drops yet"
          />
        ) : (
          [
            <Summary
              key="summary"
              left={`${+hidden
                .reduce((sum, d) => sum + (Number(d.amountPerClaim) / 1e9) * (d.maxClaims - d.claimed), 0)
                .toFixed(4)} SOL`}
              leftLabel="still waiting to be found"
              right={String(hidden.reduce((sum, d) => sum + d.claimed, 0))}
              rightLabel={
                hidden.reduce((sum, d) => sum + d.claimed, 0) === 1
                  ? 'person found your drops'
                  : 'people found your drops'
              }
            />,
            ...hidden.map((d, i) => {
              const color = dropColor(d.color)
              const sol = Number(d.amountPerClaim) / 1e9
              return (
                <Row
                  delay={i}
                  emoji={dropEmoji(d.emoji)}
                  key={d.address}
                  onPress={() => open(d.address)}
                  soft={color.soft}
                >
                  <TitleRow address={d.address} title={d.title || 'Untitled drop'} />
                  <Text numberOfLines={1} style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 13 }}>
                    {d.claimed} of {d.maxClaims} found · {sol} SOL each
                  </Text>
                  <ClaimsBar claimed={d.claimed} color={color.main} max={d.maxClaims} />
                </Row>
              )
            }),
          ]
        )
      ) : claims.isLoading ? (
        <ActivityIndicator color={G.accent} />
      ) : found.length === 0 ? (
        <Empty
          action={<PrimaryButton label="Open radar" onPress={() => router.push('/radar')} variant="secondary" />}
          text="Walk to a drop on the radar and claim it. Your finds are listed here."
          title="Nothing found yet"
        />
      ) : (
        [
          <Summary
            key="summary"
            left={`${+found.reduce((sum, c) => sum + Number(byAddress.get(c.drop)?.amountPerClaim ?? 0n) / 1e9, 0).toFixed(4)} SOL`}
            leftLabel="collected from drops"
            right={String(found.length)}
            rightLabel={found.length === 1 ? 'place visited' : 'places visited'}
          />,
          ...found.map((c, i) => {
            const d = byAddress.get(c.drop)
            const when = new Date(Number(c.claimedAt) * 1000)
            return (
              <Row
                delay={i}
                emoji={d ? dropEmoji(d.emoji) : '📍'}
                key={c.address}
                onPress={d ? () => open(d.address) : undefined}
                soft={d ? dropColor(d.color).soft : G.surfaceHigh}
              >
                <TitleRow address={c.drop} title={d?.title || 'Closed drop'} />
                <Text numberOfLines={1} style={{ fontFamily: F.regular, color: G.textMuted, fontSize: 13 }}>
                  {d ? `+${Number(d.amountPerClaim) / 1e9} SOL · ` : ''}
                  {when.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · {c.distanceM} m from the
                  spot
                </Text>
              </Row>
            )
          }),
        ]
      )}
    </ScrollView>
  )
}

function TitleRow({ address, title }: { address: string; title: string }) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
      <Text numberOfLines={1} style={{ color: G.text, flexShrink: 1, fontFamily: F.semibold, fontSize: 16 }}>
        {title}
      </Text>
      <DropsUiCode address={address} />
    </View>
  )
}

function Summary({
  left,
  leftLabel,
  right,
  rightLabel,
}: {
  left: string
  leftLabel: string
  right: string
  rightLabel: string
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 4 }}>
      {[
        [left, leftLabel],
        [right, rightLabel],
      ].map(([value, label]) => (
        <View
          key={label}
          style={{
            backgroundColor: G.surface,
            borderColor: G.border,
            borderRadius: 16,
            borderWidth: 1,
            flex: 1,
            gap: 2,
            padding: 14,
          }}
        >
          <Text style={{ color: G.text, fontFamily: F.displayBold, fontSize: 20 }}>{value}</Text>
          <Text style={{ color: G.textMuted, fontFamily: F.regular, fontSize: 12 }}>{label}</Text>
        </View>
      ))}
    </View>
  )
}

function Segmented<T extends string>({
  onChange,
  options,
  value,
}: {
  onChange(v: T): void
  options: { key: T; label: string }[]
  value: T
}) {
  return (
    <View
      style={{
        backgroundColor: G.surface,
        borderColor: G.border,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        padding: 3,
      }}
    >
      {options.map((o) => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: value === o.key }}
          key={o.key}
          onPress={() => onChange(o.key)}
          style={{
            alignItems: 'center',
            backgroundColor: value === o.key ? G.surfaceHigh : 'transparent',
            borderRadius: 9,
            flex: 1,
            paddingVertical: 9,
          }}
        >
          <Text
            style={{
              color: value === o.key ? G.text : G.textMuted,
              fontFamily: value === o.key ? F.semibold : F.regular,
            }}
          >
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}

function Row({
  children,
  delay = 0,
  emoji,
  onPress,
  soft,
}: {
  children: React.ReactNode
  delay?: number
  emoji: string
  onPress?: () => void
  soft: string
}) {
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(delay, 8) * 50).duration(320)}>
      <Pressable
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: pressed ? G.surfaceHigh : G.surface,
          borderColor: G.border,
          borderRadius: 16,
          borderWidth: 1,
          flexDirection: 'row',
          gap: 12,
          padding: 14,
        })}
      >
        <View
          style={{
            alignItems: 'center',
            backgroundColor: soft,
            borderRadius: 12,
            height: 44,
            justifyContent: 'center',
            width: 44,
          }}
        >
          <Text style={{ fontFamily: F.regular, fontSize: 22 }}>{emoji}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>{children}</View>
      </Pressable>
    </Animated.View>
  )
}

function Empty({ action, text, title }: { action: React.ReactNode; text: string; title: string }) {
  return (
    <View style={{ alignItems: 'stretch', gap: 10, paddingVertical: 32 }}>
      <Text style={{ color: G.text, fontSize: 17, fontFamily: F.semibold, textAlign: 'center' }}>{title}</Text>
      <Text style={{ fontFamily: F.regular, color: G.textMuted, lineHeight: 20, textAlign: 'center' }}>{text}</Text>
      <View style={{ marginTop: 8 }}>{action}</View>
    </View>
  )
}
