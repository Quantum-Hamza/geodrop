import { Stack } from 'expo-router/stack'

import { HeaderTitle, headerOptions, NetworkChip } from '@/features/drops/ui/header-options'

export default function MyDropsLayout() {
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen
        name="index"
        options={{
          headerRight: () => <NetworkChip />,
          headerTitle: () => <HeaderTitle title="My drops" />,
          title: 'My drops',
        }}
      />
    </Stack>
  )
}
