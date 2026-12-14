import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { UserAvatar } from '../components/UserAvatar';
import { Text } from '../components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../components/NightSky';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../context/Auth';
import { useSettings, useThemedStyles } from '../context/Settings';
import { listFriends, type Friend } from '../services/socialService';
import { radius, type Theme } from '../theme/colors';

/** Выбор друга, которому отправить стих из Библии. Стих открывается в чате как черновик — отправка по кнопке. */
export default function ShareFriendScreen() {
  const params = useLocalSearchParams<{ body: string; ref: string }>();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { profile, available } = useAuth();
  const [friends, setFriends] = useState<Friend[] | null>(null);

  useEffect(() => {
    if (!profile) return;
    listFriends()
      .then((f) => setFriends(f.filter((x) => x.status === 'accepted')))
      .catch(() => setFriends([]));
  }, [profile]);

  const pick = (f: Friend) =>
    router.replace({
      pathname: '/chat/[id]',
      params: { id: f.userId, name: f.name ?? '', draftBody: params.body, draftRef: params.ref },
    });

  return (
    <View style={s.root}>
      <NightSky variant="night" glowY={0.1} />
      <ScreenHeader title={t('chat.pick')} />
      <View style={s.quote}>
        <Text style={s.quoteText} numberOfLines={3}>
          «{params.body}»
        </Text>
        <Text style={s.quoteRef}>— {params.ref}</Text>
      </View>
      {!profile ? (
        <View style={s.center}>
          <Text style={s.info}>{available ? t('friends.signIn') : t('auth.notConfigured')}</Text>
          {available && (
            <Pressable style={s.btn} onPress={() => router.push('/auth')}>
              <Text style={s.btnText}>{t('profile.signIn')}</Text>
            </Pressable>
          )}
        </View>
      ) : friends === null ? (
        <ActivityIndicator color={theme_.accent} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={friends}
          keyExtractor={(f) => String(f.friendshipId)}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          ListEmptyComponent={<Text style={s.info}>{t('friends.empty')}</Text>}
          renderItem={({ item }) => (
            <Pressable style={s.row} onPress={() => pick(item)}>
              <UserAvatar url={item.avatarUrl} size={32} />
              <Text style={s.name} numberOfLines={1}>
                {item.name || t('friends.unnamed')}
              </Text>
              <Ionicons name="send" size={18} color={theme_.accent} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  quote: {
    marginHorizontal: 16,
    marginTop: 6,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.cardTranslucent,
    gap: 6,
  },
  quoteText: { color: t.text, fontSize: 15, lineHeight: 22, fontStyle: 'italic' as const },
  quoteRef: { color: t.accent, fontSize: 13, fontWeight: '700' as const },
  center: { alignItems: 'center' as const, padding: 30, gap: 14 },
  info: { color: t.textSecondary, fontSize: 14, lineHeight: 20, textAlign: 'center' as const },
  btn: {
    height: 46,
    paddingHorizontal: 28,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  btnText: { color: t.onAccent, fontSize: 14, fontWeight: '800' as const },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    backgroundColor: t.cardTranslucent,
  },
  name: { flex: 1, color: t.text, fontSize: 15, fontWeight: '800' as const },
});
