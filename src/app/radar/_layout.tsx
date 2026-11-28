import { Stack } from 'expo-router/stack'
import { Text } from 'react-native'

import { F, G } from '@/features/drops/ui/drop-theme'
import { headerOptions, NetworkChip } from '@/features/drops/ui/header-options'

export default function RadarLayout() {
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen
        name="index"
        options={{
          headerRight: () => <NetworkChip />,
          headerTitle: () => (
            <Text style={{ color: G.text, fontSize: 22, fontFamily: F.displayBold }}>
              Geo<Text style={{ fontFamily: F.regular, color: G.accent }}>drop</Text>
            </Text>
          ),
          title: 'Radar',
        }}
      />
      <Stack.Screen name="[address]" options={{ title: '' }} />
      <Stack.Screen name="create" options={{ title: 'Hide a drop' }} />
    </Stack>
  )
}
