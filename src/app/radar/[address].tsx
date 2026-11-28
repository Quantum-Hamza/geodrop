import type { Address } from '@solana/kit'
import { useLocalSearchParams } from 'expo-router'

import { DropsFeatureDetail } from '@/features/drops/drops-feature-detail'

export default function DropDetail() {
  const { address } = useLocalSearchParams<{ address: string }>()
  return <DropsFeatureDetail address={address as Address} />
}
