import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSettings } from '../context/Settings';

/** Плашка под часами и батареей: прокручиваемые заголовки уходят под неё, а не наезжают на статус-бар. */
export function StatusBarScrim() {
  const insets = useSafeAreaInsets();
  const { theme_ } = useSettings();
  if (insets.top <= 0) return null;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: theme_.background, opacity: 0.94 }}
    />
  );
}
