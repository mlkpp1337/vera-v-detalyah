import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { HorizonLine } from '../../components/HorizonLine';
import { QuestionCard } from '../../components/QuestionCard';
import { useAppData } from '../../context/AppData';
import { filterQuestions } from '../../services/questionsService';
import { CATEGORIES, type CategoryId } from '../../types';
import { colors, radius } from '../../theme/colors';

export default function QuestionsScreen() {
  const insets = useSafeAreaInsets();
  const { questions, loading, refresh } = useAppData();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');

  const filtered = useMemo(() => filterQuestions(questions, query, category), [questions, query, category]);

  const header = (
    <View>
      <Text style={styles.kicker}>ВЕРА В ДЕТАЛЯХ</Text>
      <Text style={styles.h1}>Сложные вопросы —{'\n'}<Text style={styles.h1Accent}>простые ответы</Text></Text>
      <HorizonLine faded style={{ marginVertical: 16 }} />

      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Какой вопрос тебя волнует?"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
        {CATEGORIES.map((c) => {
          const active = c.id === category;
          return (
            <Pressable key={c.id} onPress={() => setCategory(c.id)} style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.root}>
      <NightSky variant="night" glowY={0.12} />
      <FlatList
        data={filtered}
        keyExtractor={(q) => q.id}
        renderItem={({ item }) => <QuestionCard question={item} />}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.accent} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={36} color={colors.accent} />
            <Text style={styles.emptyTitle}>Ничего не нашлось</Text>
            <Text style={styles.emptyText}>
              Попробуй другие слова — или предложи этот вопрос во вкладке «О проекте».
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  kicker: { color: colors.accent, fontSize: 12, fontWeight: '800', letterSpacing: 2 },
  h1: { color: colors.text, fontSize: 28, fontWeight: '800', lineHeight: 34, marginTop: 8 },
  h1Accent: { color: colors.accent },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: 14,
    height: 50,
  },
  input: { flex: 1, color: colors.text, fontSize: 15 },
  chips: { marginTop: 14, marginBottom: 18, marginRight: -16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: 'rgba(23, 30, 43, 0.85)',
  },
  chipActive: { borderColor: colors.accent, backgroundColor: 'rgba(245, 166, 35, 0.14)' },
  chipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.accent },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 12 },
  emptyText: { color: colors.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});
