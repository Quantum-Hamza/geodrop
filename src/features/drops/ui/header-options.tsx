import { Text, View } from 'react-native'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { G } from '@/features/drops/ui/drop-theme'

export const headerOptions = {
  contentStyle: { backgroundColor: G.bg },
  gestureEnabled: true,
  headerShadowVisible: false,
  headerStyle: { backgroundColor: G.bg },
  headerTintColor: G.text,
  headerTitleStyle: { color: G.text, fontWeight: '600' as const },
}

/** Large left-aligned screen title with a small network chip, used on tab roots. */
export function HeaderTitle({ title }: { title: string }) {
  return <Text style={{ color: G.text, fontSize: 22, fontWeight: '700' }}>{title}</Text>
}

export function NetworkChip() {
  const { cluster } = useAppCluster()
  const name = cluster.label ?? cluster.id.replace('solana:', '')
  const mainnet = cluster.id.includes('mainnet')
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: G.surface,
        borderColor: G.border,
        borderRadius: 999,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <View style={{ backgroundColor: mainnet ? '#34D399' : '#FBBF24', borderRadius: 4, height: 7, width: 7 }} />
      <Text style={{ color: G.textMuted, fontSize: 12, textTransform: 'capitalize' }}>{name}</Text>
    </View>
  )
}
