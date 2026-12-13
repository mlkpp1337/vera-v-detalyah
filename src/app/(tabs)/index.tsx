import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { NightSky } from '../../components/NightSky';
import { HorizonLine } from '../../components/HorizonLine';
import { QuestionCard } from '../../components/QuestionCard';
import { useAppData } from '../../context/AppData';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { filterQuestions } from '../../services/questionsService';
import { CATEGORY_FILTERS, type CategoryId } from '../../types';
import { radius, type Theme } from '../../theme/colors';

export default function QuestionsScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { questions, fallback, loading, refresh } = useAppData();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');

  const filtered = useMemo(() => filterQuestions(questions, query, category), [questions, query, category]);

  const header = (
    <View>
      <Text style={s.kicker}>{t('questions.kicker')}</Text>
      <Text style={s.h1}>
        {t('questions.title1')}
        {'\n'}
        <Text style={s.h1Accent}>{t('questions.title2')}</Text>
      </Text>
      <HorizonLine faded style={{ marginVertical: 16 }} />

      <Pressable style={({ pressed }) => [s.ask, pressed && { opacity: 0.8 }]} onPress={() => router.push('/ask')}>
        <View style={s.askIcon}>
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={theme_.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.askTitle}>{t('questions.askTitle')}</Text>
          <Text style={s.askSub}>{t('questions.askSub')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme_.accent} />
      </Pressable>

      <View style={s.search}>
        <Ionicons name="search" size={18} color={theme_.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('questions.search')}
          placeholderTextColor={theme_.textMuted}
          style={s.input}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={theme_.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chips} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
        {CATEGORY_FILTERS.map((id) => {
          const active = id === category;
          return (
            <Pressable key={id} onPress={() => setCategory(id)} style={[s.chip, active && s.chipActive]}>
              <Text style={[s.chipText, active && s.chipTextActive]}>{t(`cat.${id}`)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {fallback && (
        <View style={s.note}>
          <Ionicons name="language-outline" size={16} color={theme_.accent} />
          <Text style={s.noteText}>{t('questions.fallbackNote')}</Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={s.root}>
      <NightSky variant="night" glowY={0.12} />
      <FlatList
        data={filtered}
        keyExtractor={(q) => q.id}
        renderItem={({ item }) => <QuestionCard question={item} />}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={theme_.accent} />}
        ListEmptyComponent={
          loading ? undefined : (
            <View style={s.empty}>
              <Ionicons name="search-outline" size={36} color={theme_.accent} />
              <Text style={s.emptyTitle}>{t('questions.emptyTitle')}</Text>
              <Text style={s.emptyText}>{t('questions.emptyText')}</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  kicker: { color: t.accent, fontSize: 12, fontWeight: '800' as const, letterSpacing: 2 },
  h1: { color: t.text, fontSize: 28, fontWeight: '800' as const, lineHeight: 34, marginTop: 8 },
  h1Accent: { color: t.accent },
  search: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: t.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    paddingHorizontal: 14,
    height: 50,
  },
  input: { flex: 1, color: t.text, fontSize: 15 },
  ask: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 14,
    marginBottom: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.cardTranslucent,
  },
  askIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.accentSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  askTitle: { color: t.text, fontSize: 15, fontWeight: '800' as const },
  askSub: { color: t.textSecondary, fontSize: 12, lineHeight: 17, marginTop: 2 },
  chips: { marginTop: 14, marginBottom: 18, marginRight: -16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.cardBorder,
    backgroundColor: t.cardTranslucent,
  },
  chipActive: { borderColor: t.accent, backgroundColor: t.accentSoft },
  chipText: { color: t.textSecondary, fontSize: 13, fontWeight: '600' as const },
  chipTextActive: { color: t.accent },
  note: {
    flexDirection: 'row' as const,
    gap: 8,
    alignItems: 'center' as const,
    padding: 12,
    borderRadius: 12,
    backgroundColor: t.accentSoft,
    borderWidth: 1,
    borderColor: t.accentBorder,
    marginBottom: 14,
  },
  noteText: { flex: 1, color: t.textSecondary, fontSize: 13, lineHeight: 18 },
  empty: { alignItems: 'center' as const, paddingVertical: 48, paddingHorizontal: 24 },
  emptyTitle: { color: t.text, fontSize: 17, fontWeight: '700' as const, marginTop: 12 },
  emptyText: { color: t.textSecondary, fontSize: 14, textAlign: 'center' as const, marginTop: 6, lineHeight: 20 },
});
