import { Stack } from 'expo-router/stack'

import { HeaderTitle, headerOptions, NetworkChip } from '@/features/drops/ui/header-options'

export default function ProfileLayout() {
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen
        name="index"
        options={{
          headerRight: () => <NetworkChip />,
          headerTitle: () => <HeaderTitle title="Profile" />,
          title: 'Profile',
        }}
      />
      <Stack.Screen name="network" options={{ title: 'Network' }} />
      <Stack.Screen name="activity" options={{ title: 'Transaction history' }} />
      <Stack.Screen name="wallet-test" options={{ title: 'Wallet test' }} />
      <Stack.Screen name="about" options={{ title: 'Privacy & how it works' }} />
    </Stack>
  )
}
