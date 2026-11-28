import '../global.css'
// Registers the background geofence task. Must load before anything else renders.
import '@/features/nearby/nearby-task'

import Ionicons from '@expo/vector-icons/Ionicons'
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter'
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk'
import * as Notifications from 'expo-notifications'
import { type Href, useRouter } from 'expo-router'
import { Tabs } from 'expo-router/js-tabs'
import { useEffect } from 'react'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { G } from '@/features/drops/ui/drop-theme'
import { setupNotifications } from '@/features/nearby/nearby-alerts'
import { setTheme } from '@/features/shell/data-access/use-theme'

// Geodrop is designed dark-first.
setTheme('dark')
setupNotifications().catch(() => undefined)

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  })
  // Keep the splash up for the split second fonts take; fall back to system fonts on error.
  if (!fontsLoaded && !fontError) return null

  return (
    <AppProviders>
      <AppTabs />
    </AppProviders>
  )
}

/** Tapping a "drop nearby" alert opens that drop, whether the app was running or not. */
function useOpenFromNotification() {
  const router = useRouter()
  const last = Notifications.useLastNotificationResponse()
  useEffect(() => {
    const url = last?.notification.request.content.data?.url
    if (typeof url === 'string' && url.startsWith('/radar/') && !url.endsWith('/test')) {
      router.push(url as Href)
    }
  }, [last, router])
}

function AppTabs() {
  useOpenFromNotification()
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
            <Ionicons
              color={focused ? G.accent : (color as string)}
              name={focused ? 'radio' : 'radio-outline'}
              size={size}
            />
          ),
          title: 'Radar',
        }}
      />
      <Tabs.Screen
        name="my-drops"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              color={focused ? G.accent : (color as string)}
              name={focused ? 'albums' : 'albums-outline'}
              size={size}
            />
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
