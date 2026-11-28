import { Stack } from 'expo-router/stack'
import { Text, View } from 'react-native'

import { G } from '@/features/drops/ui/drop-theme'

const header = {
  headerShadowVisible: false,
  headerStyle: { backgroundColor: G.bg },
  headerTintColor: G.gold,
  headerTitleStyle: { color: G.text, fontWeight: '800' as const },
}

export default function DropsLayout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: G.bg }, gestureEnabled: true, ...header }}>
      <Stack.Screen
        name="index"
        options={{
          headerTitle: () => (
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
              <Text style={{ fontSize: 22 }}>📡</Text>
              <Text style={{ color: G.text, fontSize: 24, fontWeight: '900', letterSpacing: 0.5 }}>
                Geo<Text style={{ color: G.gold }}>drop</Text>
              </Text>
            </View>
          ),
          title: 'Radar',
        }}
      />
      <Stack.Screen name="[address]" options={{ title: '' }} />
      <Stack.Screen name="create" options={{ title: 'Hide a drop' }} />
    </Stack>
  )
}
