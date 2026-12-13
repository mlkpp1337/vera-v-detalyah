import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppDataProvider } from '../context/AppData';
import { AuthProvider } from '../context/Auth';
import { SettingsProvider, useSettings } from '../context/Settings';
import { StreakProvider } from '../context/Streak';
import { IntroSplash } from '../components/IntroSplash';
import { InAppBanner } from '../components/InAppBanner';
import { StatusBarScrim } from '../components/StatusBarScrim';
import { PushManager } from '../components/PushManager';
import { InboxProvider } from '../context/Inbox';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function AppShell() {
  const { theme_, ready } = useSettings();
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    // Нативная заставка — пустой фон того же цвета; как только настройки прочитаны, сразу показываем «Вера в деталях».
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  const finishIntro = useCallback(() => setIntroDone(true), []);

  return (
    <View style={{ flex: 1, backgroundColor: theme_.background }}>
      <StatusBar style={!introDone || theme_.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme_.background },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="question/[id]" />
        <Stack.Screen name="bible/[book]" />
        <Stack.Screen name="bible/read" />
        <Stack.Screen name="bible/translations" options={{ presentation: 'modal' }} />
        <Stack.Screen name="about" />
        <Stack.Screen name="ask" />
        <Stack.Screen name="profile-edit" />
        <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
        <Stack.Screen name="auth-callback" />
        <Stack.Screen name="admin/editor" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="share-friend" options={{ presentation: 'modal' }} />
      </Stack>
      {introDone && <StatusBarScrim />}
      {introDone && <InAppBanner />}
      {introDone && <PushManager />}
      {ready && !introDone && <IntroSplash onFinish={finishIntro} />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <AuthProvider>
          <StreakProvider>
            <AppDataProvider>
              <InboxProvider>
                <AppShell />
              </InboxProvider>
            </AppDataProvider>
          </StreakProvider>
        </AuthProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
