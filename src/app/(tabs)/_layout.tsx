import React from 'react';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../../context/Settings';
import { useAuth } from '../../context/Auth';
import { badgeText, useInbox } from '../../context/Inbox';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const icon =
  (active: IconName, inactive: IconName) =>
  ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => (
    <Ionicons name={focused ? active : inactive} color={typeof color === 'string' ? color : undefined} size={size} />
  );

export default function TabsLayout() {
  const { t, theme_ } = useSettings();
  const { isAdmin } = useAuth();
  const { badge } = useInbox();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme_.accent,
        tabBarInactiveTintColor: theme_.textMuted,
        tabBarStyle: { backgroundColor: theme_.tabBar, borderTopColor: theme_.tabBorder, borderTopWidth: 1 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        // Подписи вкладок не растут от системного «Крупного шрифта»: иначе они обрезаются до «Сохран…».
        tabBarAllowFontScaling: false,
        sceneStyle: { backgroundColor: theme_.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tab.questions'), tabBarIcon: icon('help-circle', 'help-circle-outline') }} />
      <Tabs.Screen name="bible" options={{ title: t('tab.bible'), tabBarIcon: icon('book', 'book-outline') }} />
      <Tabs.Screen name="saved" options={{ title: t('tab.saved'), tabBarIcon: icon('bookmark', 'bookmark-outline') }} />
      <Tabs.Screen name="friends" options={{
          title: t('tab.friends'),
          tabBarIcon: icon('people', 'people-outline'),
          tabBarBadge: badgeText(badge),
          tabBarBadgeStyle: { backgroundColor: '#FF3B30', color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
        }} />
      <Tabs.Screen name="profile" options={{ title: t('tab.profile'), tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
      <Tabs.Screen
        name="admin"
        options={{ title: t('tab.admin'), href: isAdmin ? undefined : null, tabBarIcon: icon('construct', 'construct-outline') }}
      />
    </Tabs>
  );
}
