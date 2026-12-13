import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '../../components/Text';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { useAuth } from '../../context/Auth';
import { useAppData } from '../../context/AppData';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { deleteQuestion, deleteSuggestion, listAllQuestions, listSuggestions, type Suggestion } from '../../services/adminService';
import type { Question } from '../../types';
import { radius, type Theme } from '../../theme/colors';

export default function AdminScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { isAdmin } = useAuth();
  const { refresh: refreshPublic } = useAppData();
  const [ideas, setIdeas] = useState<Suggestion[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const [a, b] = await Promise.all([listSuggestions(), listAllQuestions()]);
      setIdeas(a);
      setQuestions(b);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!isAdmin) {
    return (
      <View style={[s.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={s.muted}>403</Text>
      </View>
    );
  }

  const removeIdea = async (id: number) => {
    await deleteSuggestion(id).catch(() => undefined);
    setIdeas((p) => p.filter((x) => x.id !== id));
  };

  const removeQuestion = (q: Question) => {
    Alert.alert(t('admin.deleteConfirm'), q.title, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteQuestion(q.id).catch(() => undefined);
          setQuestions((p) => p.filter((x) => x.id !== q.id));
          refreshPublic();
        },
      },
    ]);
  };

  return (
    <View style={s.root}>
      <NightSky variant="warm" glowY={0.1} />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme_.accent} />}
      >
        <Text style={s.h1}>{t('admin.title')}</Text>

        <Pressable style={s.primary} onPress={() => router.push('/admin/editor')}>
          <Ionicons name="add-circle-outline" size={20} color={theme_.onAccent} />
          <Text style={s.primaryText}>{t('admin.new')}</Text>
        </Pressable>

        {error && <Text style={[s.muted, { color: theme_.danger }]}>{error}</Text>}

        <Text style={s.section}>
          {t('admin.suggestions')} ({ideas.length})
        </Text>
        {loading && ideas.length === 0 ? <ActivityIndicator color={theme_.accent} /> : null}
        {!loading && ideas.length === 0 && <Text style={s.muted}>{t('admin.noSuggestions')}</Text>}
        {ideas.map((idea) => (
          <View key={idea.id} style={s.card}>
            <Text style={s.ideaText}>{idea.text}</Text>
            <Text style={s.small}>
              {new Date(idea.createdAt).toLocaleString()} · {(idea.lang ?? 'ru').toUpperCase()}
              {idea.email ? ` · ${idea.email}` : ''}
            </Text>
            <View style={s.row}>
              <Pressable
                style={s.smallBtn}
                onPress={() => router.push({ pathname: '/admin/editor', params: { idea: idea.text, lang: idea.lang ?? 'ru' } })}
              >
                <Ionicons name="create-outline" size={16} color={theme_.accent} />
                <Text style={s.smallBtnText}>{t('admin.useIdea')}</Text>
              </Pressable>
              <Pressable style={s.smallBtn} onPress={() => removeIdea(idea.id)}>
                <Ionicons name="trash-outline" size={16} color={theme_.textMuted} />
              </Pressable>
            </View>
          </View>
        ))}

        <Text style={s.section}>
          {t('admin.questions')} ({questions.length})
        </Text>
        {questions.map((q) => (
          <View key={q.id} style={s.card}>
            <Text style={s.small}>
              {q.lang.toUpperCase()} · {t(`cat.${q.category}`)}
            </Text>
            <Text style={s.ideaText}>{q.title}</Text>
            <View style={s.row}>
              <Pressable style={s.smallBtn} onPress={() => router.push({ pathname: '/admin/editor', params: { id: q.id } })}>
                <Ionicons name="create-outline" size={16} color={theme_.accent} />
                <Text style={s.smallBtnText}>{t('admin.edit')}</Text>
              </Pressable>
              <Pressable style={s.smallBtn} onPress={() => removeQuestion(q)}>
                <Ionicons name="trash-outline" size={16} color={theme_.danger} />
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  h1: { color: t.text, fontSize: 26, fontWeight: '800' as const, marginBottom: 14 },
  section: { color: t.accent, fontSize: 13, fontWeight: '800' as const, letterSpacing: 1, marginTop: 22, marginBottom: 10 },
  muted: { color: t.textMuted, fontSize: 14, marginVertical: 6 },
  small: { color: t.textMuted, fontSize: 12, marginTop: 6 },
  card: {
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 14,
    marginBottom: 10,
  },
  ideaText: { color: t.text, fontSize: 15, lineHeight: 21, fontWeight: '600' as const, marginTop: 2 },
  row: { flexDirection: 'row' as const, gap: 8, marginTop: 10 },
  smallBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  smallBtnText: { color: t.accent, fontSize: 13, fontWeight: '700' as const },
  primary: {
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  primaryText: { color: t.onAccent, fontSize: 15, fontWeight: '800' as const },
});
