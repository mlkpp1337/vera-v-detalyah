import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { Text } from './Text';
import { Ionicons } from '@expo/vector-icons';
import { useThemedStyles } from '../context/Settings';
import { radius, type Theme } from '../theme/colors';

type Props = { visible: boolean; title: string; message: string; onHide: () => void };

/** Мягкое всплывающее уведомление. Скрывается само через 3 секунды. */
export function Toast({ visible, title, message, onHide }: Props) {
  const s = useThemedStyles(makeStyles);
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
      style={[s.toast, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}
    >
      <View style={s.icon}>
        <Ionicons name="checkmark" size={18} color={s.iconColor.color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.message}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const makeStyles = (t: Theme) => ({
  toast: {
    position: 'absolute' as const,
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    backgroundColor: t.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.accentBorder,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  icon: { width: 30, height: 30, borderRadius: 15, backgroundColor: t.accent, alignItems: 'center' as const, justifyContent: 'center' as const },
  iconColor: { color: t.onAccent },
  title: { color: t.text, fontSize: 15, fontWeight: '700' as const },
  message: { color: t.textSecondary, fontSize: 13, marginTop: 2, lineHeight: 18 },
});
