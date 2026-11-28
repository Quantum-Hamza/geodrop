import '../global.css'

import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { G } from '@/features/drops/ui/drop-theme'
import { setTheme } from '@/features/shell/data-access/use-theme'

// Geodrop is designed dark-first (night-time treasure hunt).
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
        tabBarActiveTintColor: G.gold,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: G.textMuted,
        tabBarStyle: {
          backgroundColor: G.bg,
          borderTopColor: G.border,
        },
      }}
    >
      <Tabs.Screen
        name="radar"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'radio' : 'radio-outline'} size={size} />
          ),
          title: 'Radar',
        }}
      />
      <Tabs.Screen
        name="(wallet)"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'wallet' : 'wallet-outline'} size={size} />
          ),
          title: 'Wallet',
        }}
      />
      <Tabs.Screen
        name="tools"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'construct' : 'construct-outline'} size={size} />
          ),
          title: 'Tools',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'settings' : 'settings-outline'} size={size} />
          ),
          title: 'Settings',
        }}
      />
    </Tabs>
  )
}
