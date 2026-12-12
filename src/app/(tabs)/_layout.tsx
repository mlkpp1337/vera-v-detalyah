import React from 'react';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const icon =
  (active: IconName, inactive: IconName) =>
  ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => (
    <Ionicons name={focused ? active : inactive} color={typeof color === 'string' ? color : undefined} size={size} />
  );

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: 'rgba(184, 193, 209, 0.6)',
        tabBarStyle: {
          backgroundColor: '#0B1019',
          borderTopColor: 'rgba(255, 255, 255, 0.12)',
          borderTopWidth: 1,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Вопросы', tabBarIcon: icon('help-circle', 'help-circle-outline') }} />
      <Tabs.Screen name="saved" options={{ title: 'Сохранённое', tabBarIcon: icon('bookmark', 'bookmark-outline') }} />
      <Tabs.Screen name="about" options={{ title: 'О проекте', tabBarIcon: icon('sparkles', 'sparkles-outline') }} />
    </Tabs>
  );
}
