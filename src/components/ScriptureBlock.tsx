import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { Text } from './Text';
import { useThemedStyles } from '../context/Settings';
import { radius, type Theme } from '../theme/colors';
import type { Scripture } from '../types';

/**
 * Блок «Место из Писания»: золотая рамка, ссылка-бейдж на рамке (как «Иоанна 1:29» в видео).
 * Появляется с мягким свечением рамки — та же анимация, что в роликах.
 */
export function ScriptureBlock({ scripture, title }: { scripture: Scripture; title?: string }) {
  const s = useThemedStyles(makeStyles);
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 650, delay: 150, useNativeDriver: true }).start();
  }, [appear]);

  return (
    <Animated.View
      style={[
        s.wrap,
        { opacity: appear, transform: [{ scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] },
      ]}
    >
      <View style={s.box}>
        {title ? <Text style={s.title}>{title}</Text> : null}
        <Text style={s.text}>«{scripture.text}»</Text>
      </View>
      <View style={s.refPill}>
        <Text style={s.refText}>{scripture.reference.toUpperCase()}</Text>
      </View>
    </Animated.View>
  );
}

const makeStyles = (t: Theme) => ({
  wrap: { marginTop: 14, marginBottom: 6, paddingTop: 12 },
  box: {
    borderWidth: 1.5,
    borderColor: t.accent,
    backgroundColor: t.accentSoft,
    borderRadius: radius.card,
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 18,
    shadowColor: t.accent,
    shadowOpacity: t.dark ? 0.35 : 0,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  title: { color: t.accent, fontSize: 12, fontWeight: '800' as const, letterSpacing: 1, marginBottom: 8, textAlign: 'center' as const },
  text: { color: t.text, fontSize: 17, lineHeight: 26, fontWeight: '600' as const, textAlign: 'center' as const },
  refPill: {
    position: 'absolute' as const,
    top: 0,
    alignSelf: 'center' as const,
    backgroundColor: t.dark ? '#141A28' : t.card,
    borderWidth: 1.5,
    borderColor: t.accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  refText: { color: t.text, fontSize: 11, fontWeight: '800' as const, letterSpacing: 1 },
});
