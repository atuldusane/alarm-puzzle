import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAlarmRuntime } from '@/alarms/useAlarmRuntime';
import { fontAssets, useNightComfort, useTheme } from '@/theme/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Keep the tabs underneath any screen opened directly (deep link, reload), so "back" always has somewhere to go.
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);
  const { c, scheme } = useTheme();
  useNightComfort();
  useAlarmRuntime();

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    // Swipe actions on alarm cards need gesture-handler's root.
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, statusBarStyle: scheme === 'dark' ? 'light' : 'dark' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="alarm/[id]" options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }} />
        <Stack.Screen name="calibrate-squats" options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }} />
        <Stack.Screen
          name="ring"
          options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade', statusBarStyle: 'light', statusBarHidden: true }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}
