import '../global.css'

import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { G } from '@/features/drops/ui/drop-theme'
import { setTheme } from '@/features/shell/data-access/use-theme'

// Geodrop is designed dark-first.
setTheme('dark')

export const unstable_settings = { initialRouteName: 'radar' }

export default function Layout() {
  return (
    <AppProviders>
      <AppTabs />
    </AppProviders>
  )
}

function AppTabs() {

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: G.bg },
        tabBarActiveTintColor: G.text,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: G.textMuted,
        tabBarStyle: { backgroundColor: G.bg, borderTopColor: G.border },
      }}
    >
      <Tabs.Screen
        name="radar"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={focused ? G.accent : (color as string)} name={focused ? 'radio' : 'radio-outline'} size={size} />
          ),
          title: 'Radar',
        }}
      />
      <Tabs.Screen
        name="my-drops"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={focused ? G.accent : (color as string)} name={focused ? 'albums' : 'albums-outline'} size={size} />
          ),
          title: 'My drops',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              color={focused ? G.accent : (color as string)}
              name={focused ? 'person-circle' : 'person-circle-outline'}
              size={size}
            />
          ),
          title: 'Profile',
        }}
      />
      <Tabs.Screen name="index" options={{ href: null }} />
    </Tabs>
  )
}
