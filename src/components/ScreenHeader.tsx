import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSettings, useThemedStyles } from '../context/Settings';
import type { Theme } from '../theme/colors';

/** Верхняя панель вложенных экранов: кнопка «назад», заголовок и необязательный элемент справа. */
export function ScreenHeader({ title, right }: { title?: string; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View style={[s.bar, { paddingTop: insets.top + 6 }]}>
      <Pressable onPress={back} hitSlop={10} style={s.btn} accessibilityLabel={t('common.back')}>
        <Ionicons name="chevron-back" size={22} color={theme_.text} />
      </Pressable>
      <Text style={s.title} numberOfLines={1}>
        {title ?? ''}
      </Text>
      <View style={s.right}>{right}</View>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  bar: { flexDirection: 'row' as const, alignItems: 'center' as const, paddingHorizontal: 12, paddingBottom: 8, gap: 10 },
  btn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.overlay,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  title: { flex: 1, color: t.text, fontSize: 17, fontWeight: '800' as const },
  right: { minWidth: 38, alignItems: 'flex-end' as const },
});
