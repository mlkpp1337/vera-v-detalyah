import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, Share, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { useAuth } from '../../context/Auth';
import { badgeText, useInbox } from '../../context/Inbox';
import { useSettings, useThemedStyles } from '../../context/Settings';
import {
  acceptFriend,
  findUser,
  getMyFriendCode,
  lastMessages,
  listFriends,
  removeFriendship,
  sendFriendRequest,
  type Friend,
  type FoundUser,
  type Message,
} from '../../services/socialService';
import { radius, type Theme } from '../../theme/colors';

export default function FriendsScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { profile, available } = useAuth();
  const { unread, friendsVersion, addListener, refresh } = useInbox();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [last, setLast] = useState<Map<string, Message>>(new Map());
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<FoundUser | null | 'none'>(null);
  const [note, setNote] = useState<string | null>(null);

  // silent: автообновление без крутилки сверху.
  const load = useCallback(async (silent = false) => {
    if (!profile) return;
    if (!silent) setLoading(true);
    try {
      const [f, l, c] = await Promise.all([listFriends(), lastMessages(), getMyFriendCode()]);
      setFriends(f);
      setLast(l);
      setCode(c);
    } catch (e) {
      console.warn('[friends] load failed', e);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      load();
      refresh();
    }, [load, refresh]),
  );

  // Новое сообщение сразу поднимает чат наверх; новая или принятая заявка перезагружает список.
  useEffect(() => addListener((m) => setLast((prev) => new Map(prev).set(m.sender, m))), [addListener]);
  useEffect(() => {
    if (friendsVersion > 0) load(true);
  }, [friendsVersion, load]);

  if (!profile) {
    return (
      <View style={s.root}>
        <NightSky variant="night" glowY={0.25} />
        <View style={[s.center, { paddingTop: insets.top + 40 }]}>
          <Ionicons name="people-outline" size={44} color={theme_.accent} />
          <Text style={s.info}>{available ? t('friends.signIn') : t('auth.notConfigured')}</Text>
          {available && (
            <Pressable style={s.primaryBtn} onPress={() => router.push('/auth')}>
              <Text style={s.primaryText}>{t('profile.signIn')}</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  const search = async () => {
    setNote(null);
    setFound(null);
    try {
      const u = await findUser(query);
      setFound(u ?? 'none');
    } catch {
      setNote(t('common.error'));
    }
  };

  const add = async (u: FoundUser) => {
    try {
      const r = await sendFriendRequest(u.id);
      setNote(r === 'sent' ? t('friends.sent') : t('friends.exists'));
      setFound(null);
      setQuery('');
      load(true);
    } catch {
      setNote(t('common.error'));
    }
  };

  const act = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch {
      Alert.alert(t('common.error'));
    }
    load(true);
    refresh();
  };

  const confirmRemove = (f: Friend) =>
    Alert.alert(t('friends.remove'), t('friends.removeConfirm', { name: f.name || t('friends.unnamed') }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => act(() => removeFriendship(f.friendshipId)) },
    ]);

  const preview = (m: Message | undefined) => {
    if (!m) return t('friends.noMessages');
    const who = m.sender === profile.id ? t('friends.you') : '';
    const tag = m.kind === 'verse' ? `${t('friends.verse')}: ` : m.kind === 'thought' ? `${t('friends.thought')}: ` : '';
    return `${who}${tag}${m.kind === 'verse' && m.ref ? m.ref : m.body}`;
  };

  const incoming = friends.filter((f) => f.status === 'incoming');
  const outgoing = friends.filter((f) => f.status === 'outgoing');
  const accepted = friends
    .filter((f) => f.status === 'accepted')
    .sort((a, b) => (last.get(b.userId)?.createdAt ?? '').localeCompare(last.get(a.userId)?.createdAt ?? ''));

  return (
    <View style={s.root}>
      <NightSky variant="night" glowY={0.2} />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              load();
              refresh();
            }}
            tintColor={theme_.accent}
          />
        }
      >
        <Text style={s.h1}>{t('friends.title')}</Text>

        <View style={s.card}>
          <Text style={s.label}>{t('friends.myCode')}</Text>
          <View style={s.codeRow}>
            <Text style={s.code} selectable numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
              {code ?? '········'}
            </Text>
            <Pressable
              style={s.smallBtn}
              disabled={!code}
              onPress={() => code && Share.share({ message: t('friends.shareText', { code }) }).catch(() => undefined)}
            >
              <Ionicons name="share-social-outline" size={16} color={theme_.text} />
              <Text style={s.smallBtnText} numberOfLines={1}>{t('friends.shareCode')}</Text>
            </Pressable>
          </View>

          <View style={s.searchRow}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('friends.placeholder')}
              placeholderTextColor={theme_.textMuted}
              style={s.input}
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={search}
              returnKeyType="search"
            />
            <Pressable style={s.findBtn} onPress={search}>
              <Ionicons name="search" size={18} color={theme_.onAccent} />
            </Pressable>
          </View>
          {found === 'none' && <Text style={s.note}>{t('friends.notFound')}</Text>}
          {found && found !== 'none' && (
            <View style={s.foundRow}>
              <Avatar s={s} color={theme_.accent} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{found.name || t('friends.unnamed')}</Text>
                <Text style={s.small} numberOfLines={1}>{found.friendCode}</Text>
              </View>
              <Pressable style={s.primarySmall} onPress={() => add(found)}>
                <Text style={s.primaryText}>{t('friends.add')}</Text>
              </Pressable>
            </View>
          )}
          {note && <Text style={s.note}>{note}</Text>}
        </View>

        {incoming.length > 0 && (
          <>
            <Text style={s.section}>{t('friends.incoming')}</Text>
            {incoming.map((f) => (
              <View key={f.friendshipId} style={[s.card, s.foundRow]}>
                <Avatar s={s} color={theme_.accent} />
                <Text style={[s.name, { flex: 1 }]} numberOfLines={1}>
                  {f.name || t('friends.unnamed')}
                </Text>
                <Pressable style={s.primarySmall} onPress={() => act(() => acceptFriend(f.friendshipId))}>
                  <Text style={s.primaryText}>{t('friends.accept')}</Text>
                </Pressable>
                <Pressable hitSlop={8} onPress={() => act(() => removeFriendship(f.friendshipId))}>
                  <Ionicons name="close" size={22} color={theme_.textMuted} accessibilityLabel={t('friends.decline')} />
                </Pressable>
              </View>
            ))}
          </>
        )}

        <Text style={s.section}>{t('friends.list')}</Text>
        {loading && friends.length === 0 ? (
          <ActivityIndicator color={theme_.accent} />
        ) : accepted.length === 0 ? (
          <Text style={s.info}>{t('friends.empty')}</Text>
        ) : (
          accepted.map((f) => (
            <Pressable
              key={f.friendshipId}
              style={[s.card, s.foundRow]}
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: f.userId, name: f.name ?? '' } })}
              onLongPress={() => confirmRemove(f)}
            >
              <Avatar s={s} color={theme_.accent} />
              <View style={{ flex: 1 }}>
                <Text style={s.name} numberOfLines={1}>
                  {f.name || t('friends.unnamed')}
                </Text>
                <Text style={[s.small, (unread.get(f.userId) ?? 0) > 0 && s.unreadText]} numberOfLines={1}>
                  {preview(last.get(f.userId))}
                </Text>
              </View>
              {(unread.get(f.userId) ?? 0) > 0 ? (
                <View style={s.unreadBadge}>
                  <Text style={s.unreadBadgeText}>{badgeText(unread.get(f.userId) ?? 0)}</Text>
                </View>
              ) : (
                <Ionicons name="chevron-forward" size={18} color={theme_.textMuted} />
              )}
            </Pressable>
          ))
        )}

        {outgoing.length > 0 && (
          <>
            <Text style={s.section}>{t('friends.outgoing')}</Text>
            {outgoing.map((f) => (
              <View key={f.friendshipId} style={[s.card, s.foundRow]}>
                <Avatar s={s} color={theme_.textMuted} />
                <Text style={[s.name, { flex: 1 }]} numberOfLines={1}>
                  {f.name || f.friendCode || t('friends.unnamed')}
                </Text>
                <Pressable hitSlop={8} onPress={() => act(() => removeFriendship(f.friendshipId))}>
                  <Ionicons name="close" size={22} color={theme_.textMuted} />
                </Pressable>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Avatar({ s, color }: { s: ReturnType<typeof makeStyles>; color: string }) {
  return (
    <View style={s.avatar}>
      <Ionicons name="person" size={18} color={color} />
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  unreadText: { color: t.text, fontWeight: '700' as const },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: '#FF3B30',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  unreadBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' as const },
  center: { alignItems: 'center' as const, paddingHorizontal: 30, gap: 14 },
  h1: { color: t.text, fontSize: 28, fontWeight: '800' as const, marginBottom: 16 },
  card: {
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 14,
    marginBottom: 10,
  },
  label: { color: t.textSecondary, fontSize: 13, fontWeight: '700' as const, marginBottom: 6 },
  codeRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, alignItems: 'center' as const, gap: 10 },
  code: { flexGrow: 1, flexShrink: 1, minWidth: 150, color: t.accent, fontSize: 24, fontWeight: '900' as const, letterSpacing: 3 },
  smallBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  smallBtnText: { color: t.text, fontSize: 13, fontWeight: '700' as const },
  searchRow: { flexDirection: 'row' as const, gap: 8, marginTop: 14 },
  input: {
    flex: 1,
    height: 44,
    color: t.text,
    fontSize: 15,
    backgroundColor: t.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.cardBorder,
    paddingHorizontal: 12,
  },
  findBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: t.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  foundRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, marginTop: 10 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.accentSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  name: { color: t.text, fontSize: 15, fontWeight: '800' as const },
  small: { color: t.textSecondary, fontSize: 13, marginTop: 2 },
  note: { color: t.textSecondary, fontSize: 13, marginTop: 10 },
  info: { color: t.textSecondary, fontSize: 14, lineHeight: 20, textAlign: 'center' as const },
  section: { color: t.text, fontSize: 18, fontWeight: '800' as const, marginTop: 14, marginBottom: 8 },
  primaryBtn: {
    height: 46,
    paddingHorizontal: 28,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primarySmall: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primaryText: { color: t.onAccent, fontSize: 14, fontWeight: '800' as const },
});
