import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppDataProvider } from '../context/AppData';
import { IntroSplash } from '../components/IntroSplash';
import { colors } from '../theme/colors';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    // Нативная заставка того же цвета сменяется анимированной сразу после первого кадра.
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  const finishIntro = useCallback(() => setIntroDone(true), []);

  return (
    <SafeAreaProvider>
      <AppDataProvider>
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
              animation: 'fade_from_bottom',
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="question/[id]" />
          </Stack>
          {!introDone && <IntroSplash onFinish={finishIntro} />}
        </View>
      </AppDataProvider>
    </SafeAreaProvider>
  );
}
