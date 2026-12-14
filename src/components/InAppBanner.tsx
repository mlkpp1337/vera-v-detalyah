import React, { useEffect, useRef, useState } from 'react';
import { UserAvatar } from './UserAvatar';
import { profileAvatar } from '../services/socialService';
import { Animated, PanResponder, Pressable, View } from 'react-native';
import { Text } from './Text';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useInbox, type Banner } from '../context/Inbox';
import { useSettings, useThemedStyles } from '../context/Settings';
import { radius, type Theme } from '../theme/colors';

const SHOW_MS = 4000;

/** Уведомление сверху экрана о новом сообщении или заявке в друзья. Нажатие открывает чат/друзей, свайп вверх — скрывает. */
export function InAppBanner() {
  const { banner, dismissBanner } = useInbox();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const current = useRef<Banner | null>(null);
  current.current = banner;

  const hide = useRef(() => {
    Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => dismissBanner());
  }).current;

  useEffect(() => {
    if (!banner) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    const timer = setTimeout(hide, SHOW_MS);
    return () => clearTimeout(timer);
  }, [banner, anim, hide]);

  const [avatar, setAvatar] = useState<string | null>(null);
  useEffect(() => {
    setAvatar(null);
    if (!banner || banner.type === 'request') return;
    let alive = true;
    profileAvatar(banner.userId).then((u) => alive && setAvatar(u)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [banner]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy < -6,
      onPanResponderRelease: (_, g) => {
        if (g.dy < -20) hide();
      },
    }),
  ).current;

  if (!banner) return null;

  const name = banner.name || t('friends.unnamed');
  let title = name;
  let text = '';
  let icon: React.ComponentProps<typeof Ionicons>['name'] = 'chatbubble';
  if (banner.type === 'message') {
    const m = banner.message;
    text = m.kind === 'verse' ? (m.ref ?? t('friends.verse')) : m.kind === 'thought' ? m.body : m.body;
  } else if (banner.type === 'request') {
    title = t('inbox.requestTitle');
    text = t('inbox.request', { name });
    icon = 'person-add';
  } else {
    title = t('inbox.acceptedTitle');
    text = t('inbox.accepted', { name });
    icon = 'people';
  }

  const open = () => {
    const b = current.current;
    hide();
    if (!b) return;
    if (b.type === 'message' || b.type === 'accepted')
      router.push({ pathname: '/chat/[id]', params: { id: b.userId, name: b.name ?? '' } });
    else router.push('/friends');
  };

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[
        s.wrap,
        {
          top: insets.top + 6,
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-120, 0] }) }],
        },
      ]}
    >
      <Pressable style={({ pressed }) => [s.card, pressed && { opacity: 0.9 }]} onPress={open}>
        {avatar ? (
          <UserAvatar url={avatar} size={36} />
        ) : (
          <View style={s.icon}>
            <Ionicons name={icon} size={18} color={theme_.onAccent} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={s.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={s.text} numberOfLines={2}>
            {text}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const makeStyles = (t: Theme) => ({
  wrap: { position: 'absolute' as const, left: 10, right: 10, zIndex: 1000, elevation: 20 },
  card: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: t.card,
    borderWidth: 1,
    borderColor: t.accentBorder,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center' as const, justifyContent: 'center' as const },
  title: { color: t.text, fontSize: 15, fontWeight: '800' as const },
  text: { color: t.textSecondary, fontSize: 13, marginTop: 2, lineHeight: 18 },
});
