import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { Text } from './Text';
import { useThemedStyles } from '../context/Settings';
import type { Theme } from '../theme/colors';

/** Янтарный бейдж-«таблетка», как «ШАГ 1» в видео. */
export function Badge({ label, style }: { label: string; style?: ViewStyle }) {
  const s = useThemedStyles(makeStyles);
  return (
    <View style={[s.badge, style]}>
      <Text style={s.text}>{label.toUpperCase()}</Text>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  badge: {
    alignSelf: 'flex-start' as const,
    borderWidth: 1.5,
    borderColor: t.accent,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: t.overlay,
    shadowColor: t.accent,
    shadowOpacity: t.dark ? 0.6 : 0,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  text: { color: t.accent, fontSize: 11, fontWeight: '800' as const, letterSpacing: 1.2 },
});
