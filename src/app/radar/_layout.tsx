import { Stack } from 'expo-router/stack'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiHeaderTitle } from '@/features/shell/ui/shell-ui-page-header'

export default function DropsLayout() {
  const { foregroundColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Stack screenOptions={{ gestureEnabled: true, ...navigationHeaderOptions }}>
      <Stack.Screen
        name="index"
        options={{
          headerTitle: () => (
            <ShellUiHeaderTitle foregroundColor={foregroundColor} icon="radio-outline" tintColor={tintColor} title="Geodrop" />
          ),
          title: 'Radar',
        }}
      />
      <Stack.Screen name="[address]" options={{ title: 'Drop' }} />
      <Stack.Screen name="create" options={{ title: 'New drop' }} />
    </Stack>
  )
}
