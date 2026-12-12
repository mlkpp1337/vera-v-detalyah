import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme/colors';

type Props = { visible: boolean; title: string; message: string; onHide: () => void };

/** Мягкое всплывающее уведомление. Скрывается само через 3 секунды. */
export function Toast({ visible, title, message, onHide }: Props) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    Animated.timing(anim, { toValue: 1, duration: 280, useNativeDriver: true }).start();
    const t = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 280, useNativeDriver: true }).start(() => onHide());
    }, 3000);
    return () => clearTimeout(t);
  }, [visible, anim, onHide]);

  if (!visible) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] },
      ]}
    >
      <View style={styles.icon}>
        <Ionicons name="checkmark" size={18} color="#0F141D" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1D2536',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    padding: 14,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  icon: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 15, fontWeight: '700' },
  message: { color: colors.textSecondary, fontSize: 13, marginTop: 2, lineHeight: 18 },
});
