import React, { useCallback, useEffect, useState } from 'react';
import { UserAvatar } from '../../components/UserAvatar';
import { profileAvatar } from '../../services/socialService';
import { ActivityIndicator, AppState, FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useAuth } from '../../context/Auth';
import { useInbox } from '../../context/Inbox';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { useBible } from '../../bible/useBible';
import { lookupVerses } from '../../bible/reference';
import {
  listMessages,
  MESSAGE_MAX,
  sendMessage,
  type Message,
  type MessageKind,
} from '../../services/socialService';
import { radius, type Theme } from '../../theme/colors';

type Draft = { kind: 'verse'; body: string; ref: string };
type Mode = 'text' | 'thought' | 'verse';

export default function ChatScreen() {
  const params = useLocalSearchParams<{ id: string; name?: string; draftBody?: string; draftRef?: string }>();
  const [avatar, setAvatar] = useState<string | null>(null);
  useEffect(() => {
    if (params.id) profileAvatar(params.id).then(setAvatar).catch(() => undefined);
  }, [params.id]);
  const friendId = params.id;
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { profile } = useAuth();
  const { addListener, markRead, setActiveChat } = useInbox();
  const { data: bible } = useBible();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>('text');
  const [text, setText] = useState('');
  const [draft, setDraft] = useState<Draft | null>(
    params.draftBody && params.draftRef ? { kind: 'verse', body: params.draftBody, ref: params.draftRef } : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listMessages(friendId)
      .then((m) => !cancelled && setMessages(m))
      .catch(() => !cancelled && setError(t('common.error')))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [friendId, t]);

  const reload = useCallback(() => {
    listMessages(friendId)
      .then(setMessages)
      .catch(() => undefined);
  }, [friendId]);

  // Пока чат на экране: его сообщения сразу прочитаны и не всплывают уведомлением.
  useFocusEffect(
    useCallback(() => {
      setActiveChat(friendId);
      markRead(friendId);
      return () => setActiveChat(null);
    }, [friendId, setActiveChat, markRead]),
  );

  useEffect(
    () =>
      addListener((m) => {
        if (m.sender !== friendId) return;
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [m, ...prev]));
        markRead(friendId);
      }),
    [addListener, friendId, markRead],
  );

  // Вернулись в приложение: догружаем то, что пришло, пока подключение было закрыто.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        reload();
        markRead(friendId);
      }
    });
    return () => sub.remove();
  }, [reload, markRead, friendId]);

  const push = async (kind: MessageKind, body: string, ref: string | null) => {
    setSending(true);
    setError(null);
    try {
      const m = await sendMessage(friendId, kind, body, ref);
      setMessages((prev) => [m, ...prev]);
      return true;
    } catch {
      setError(t('chat.sendFailed'));
      return false;
    } finally {
      setSending(false);
    }
  };

  const onSend = async () => {
    if (sending) return;
    if (draft) {
      if (await push('verse', draft.body, draft.ref)) setDraft(null);
      return;
    }
    const value = text.trim();
    if (!value) return;
    if (mode === 'verse') {
      const found = bible ? lookupVerses(bible, value) : null;
      if (!found) {
        setError(t('chat.verseNotFound'));
        return;
      }
      setError(null);
      setDraft({ kind: 'verse', body: found, ref: bible ? `${value} (${bible.name})` : value });
      setText('');
      return;
    }
    if (await push(mode, value, null)) setText('');
  };

  const placeholder = mode === 'thought' ? t('chat.thoughtPlaceholder') : mode === 'verse' ? t('chat.versePlaceholder') : t('chat.placeholder');

  const renderItem = ({ item }: { item: Message }) => {
    const mine = item.sender === profile?.id;
    const time = new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (item.kind === 'verse') {
      return (
        <View style={[s.verseCard, mine ? s.right : s.left]}>
          <Ionicons name="book-outline" size={16} color={theme_.accent} />
          <Text style={s.verseText}>«{item.body}»</Text>
          {item.ref && <Text style={s.verseRef}>— {item.ref}</Text>}
          <Text style={s.time}>{time}</Text>
        </View>
      );
    }
    return (
      <View style={[s.bubble, mine ? [s.right, s.mine] : [s.left, s.theirs], item.kind === 'thought' && s.thought]}>
        {item.kind === 'thought' && (
          <View style={s.thoughtHead}>
            <Ionicons name="bulb-outline" size={14} color={theme_.accent} />
            <Text style={s.thoughtLabel}>{t('friends.thought')}</Text>
          </View>
        )}
        <Text style={[s.msgText, mine && item.kind === 'text' && { color: theme_.onAccent }]}>{item.body}</Text>
        <Text style={[s.time, mine && item.kind === 'text' && { color: theme_.onAccent, opacity: 0.7 }]}>{time}</Text>
      </View>
    );
  };

  const modes: { id: Mode; icon: React.ComponentProps<typeof Ionicons>['name']; label: string }[] = [
    { id: 'text', icon: 'chatbubble-outline', label: t('chat.placeholder').replace('…', '') },
    { id: 'thought', icon: 'bulb-outline', label: t('friends.thought') },
    { id: 'verse', icon: 'book-outline', label: t('friends.verse') },
  ];

  return (
    <View style={s.root}>
      <NightSky variant="night" glowY={0.05} />
      <ScreenHeader title={params.name || t('friends.unnamed')} right={<UserAvatar url={avatar} size={34} />} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {loading ? (
          <ActivityIndicator color={theme_.accent} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            inverted
            data={messages}
            keyExtractor={(m) => String(m.id)}
            renderItem={renderItem}
            contentContainerStyle={{ padding: 14, gap: 8 }}
            ListEmptyComponent={<Text style={[s.empty, { transform: [{ scaleY: -1 }] }]}>{t('friends.noMessages')}</Text>}
          />
        )}

        <View style={[s.composer, { paddingBottom: insets.bottom + 8 }]}>
          {error && <Text style={s.error}>{error}</Text>}
          {draft ? (
            <View style={s.draft}>
              <Text style={s.draftLabel}>{t('chat.draft')}</Text>
              <Text style={s.verseText} numberOfLines={4}>
                «{draft.body}»
              </Text>
              <Text style={s.verseRef}>— {draft.ref}</Text>
              <Pressable hitSlop={8} style={s.draftClose} onPress={() => setDraft(null)}>
                <Ionicons name="close" size={18} color={theme_.textMuted} accessibilityLabel={t('common.cancel')} />
              </Pressable>
            </View>
          ) : (
            <View style={s.modes}>
              {modes.map((m) => (
                <Pressable key={m.id} style={[s.modeBtn, mode === m.id && s.modeOn]} onPress={() => setMode(m.id)}>
                  <Ionicons name={m.icon} size={14} color={mode === m.id ? theme_.accent : theme_.textMuted} />
                  <Text style={[s.modeText, mode === m.id && { color: theme_.accent }]}>{m.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
          <View style={s.inputRow}>
            {!draft && (
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={placeholder}
                placeholderTextColor={theme_.textMuted}
                style={s.input}
                multiline={mode !== 'verse'}
                maxLength={MESSAGE_MAX}
                autoCapitalize={mode === 'verse' ? 'words' : 'sentences'}
                onSubmitEditing={mode === 'verse' ? onSend : undefined}
              />
            )}
            <Pressable style={[s.send, draft && { flex: 1 }, sending && { opacity: 0.6 }]} onPress={onSend} disabled={sending}>
              {sending ? (
                <ActivityIndicator color={theme_.onAccent} />
              ) : (
                <Ionicons name={mode === 'verse' && !draft ? 'search' : 'send'} size={18} color={theme_.onAccent} />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  empty: { color: t.textMuted, textAlign: 'center' as const, marginTop: 30, fontSize: 14 },
  left: { alignSelf: 'flex-start' as const },
  right: { alignSelf: 'flex-end' as const },
  bubble: { maxWidth: '82%' as const, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  mine: { backgroundColor: t.accent },
  theirs: { backgroundColor: t.card, borderWidth: 1, borderColor: t.cardBorder },
  thought: { backgroundColor: t.accentSoft, borderWidth: 1, borderColor: t.accentBorder },
  thoughtHead: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5, marginBottom: 4 },
  thoughtLabel: { color: t.accent, fontSize: 12, fontWeight: '800' as const },
  msgText: { color: t.text, fontSize: 15, lineHeight: 21 },
  time: { color: t.textMuted, fontSize: 10, marginTop: 4, alignSelf: 'flex-end' as const },
  verseCard: {
    maxWidth: '88%' as const,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.cardTranslucent,
    padding: 14,
    gap: 6,
  },
  verseText: { color: t.text, fontSize: 15, lineHeight: 22, fontStyle: 'italic' as const },
  verseRef: { color: t.accent, fontSize: 13, fontWeight: '700' as const },
  composer: {
    paddingHorizontal: 12,
    paddingTop: 8,
    backgroundColor: t.tabBar,
    borderTopWidth: 1,
    borderTopColor: t.tabBorder,
    gap: 8,
  },
  error: { color: t.danger, fontSize: 13 },
  modes: { flexDirection: 'row' as const, gap: 6 },
  modeBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  modeOn: { borderColor: t.accent, backgroundColor: t.accentSoft },
  modeText: { color: t.textMuted, fontSize: 12, fontWeight: '700' as const },
  inputRow: { flexDirection: 'row' as const, alignItems: 'flex-end' as const, gap: 8 },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    color: t.text,
    fontSize: 15,
    backgroundColor: t.inputBg,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: t.cardBorder,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
  },
  send: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: t.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  draft: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.accentSoft,
    padding: 12,
    gap: 4,
  },
  draftLabel: { color: t.accent, fontSize: 12, fontWeight: '800' as const },
  draftClose: { position: 'absolute' as const, top: 8, right: 8 },
});
