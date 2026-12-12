import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NightSky } from './NightSky';
import { HorizonLine } from './HorizonLine';
import { GlowFigure } from './GlowFigure';
import { colors } from '../theme/colors';

const SHOW_MS = 2000;

/** Приветственный экран: 2 секунды, затем плавно растворяется. */
export function IntroSplash({ onFinish }: { onFinish: () => void }) {
  const insets = useSafeAreaInsets();
  const appear = useRef(new Animated.Value(0)).current;
  const fadeOut = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 700, useNativeDriver: true }).start();
    const t = setTimeout(() => {
      Animated.timing(fadeOut, { toValue: 0, duration: 450, useNativeDriver: true }).start(() => onFinish());
    }, SHOW_MS);
    return () => clearTimeout(t);
  }, [appear, fadeOut, onFinish]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fadeOut }]}>
      <NightSky variant="graphite" glowY={0.45} />
      <Animated.View
        style={[
          styles.center,
          { opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] },
        ]}
      >
        <Text style={styles.title}>Вера в деталях</Text>
        <Text style={styles.subtitle}>Глубже в суть Писания</Text>
        <View style={styles.logo}>
          <View style={styles.figure}>
            <GlowFigure height={70} />
          </View>
          <HorizonLine />
          <View style={styles.reflection}>
            <GlowFigure height={70} opacity={0.12} />
          </View>
        </View>
      </Animated.View>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={styles.footerText}>При поддержке пастора Арсентьева Вадима Александровича</Text>
        <Text style={styles.footerText}>Церковь «Освобождение», г. Петропавловск</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.background, zIndex: 100 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '800',
    textShadowColor: 'rgba(245,166,35,0.45)',
    textShadowRadius: 18,
  },
  subtitle: { color: colors.accent, fontSize: 15, fontWeight: '600', marginTop: 8, letterSpacing: 0.5 },
  logo: { width: '100%', marginTop: 48, alignItems: 'center' },
  figure: { marginBottom: -4 },
  reflection: { transform: [{ scaleY: -1 }], marginTop: -4 },
  footer: { position: 'absolute', left: 24, right: 24, bottom: 0, alignItems: 'center' },
  footerText: { color: 'rgba(255, 255, 255, 0.65)', fontSize: 12, textAlign: 'center', lineHeight: 18 },
});
