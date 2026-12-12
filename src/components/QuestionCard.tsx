import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, radius } from '../theme/colors';
import { categoryLabel, type Question } from '../types';
import { useAppData } from '../context/AppData';

export function QuestionCard({ question }: { question: Question }) {
  const { isBookmarked, toggleBookmark } = useAppData();
  const saved = isBookmarked(question.id);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/question/[id]', params: { id: question.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.accentBar} />
      <View style={styles.body}>
        <Text style={styles.category}>{categoryLabel(question.category)}</Text>
        <Text style={styles.title}>{question.title}</Text>
        <View style={styles.meta}>
          <Ionicons name="time-outline" size={14} color={colors.textMuted} />
          <Text style={styles.metaText}>{question.readMinutes} мин</Text>
          {question.tiktokUrl ? (
            <>
              <Ionicons name="play-circle-outline" size={14} color={colors.textMuted} style={{ marginLeft: 10 }} />
              <Text style={styles.metaText}>видео</Text>
            </>
          ) : null}
        </View>
      </View>
      <Pressable
        hitSlop={12}
        onPress={() => toggleBookmark(question.id)}
        style={styles.bookmark}
        accessibilityLabel={saved ? 'Убрать из закладок' : 'В закладки'}
      >
        <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={22} color={saved ? colors.accent : colors.textSecondary} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: 'rgba(23, 30, 43, 0.92)',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: 12,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  accentBar: { width: 3, backgroundColor: colors.accent, opacity: 0.85 },
  body: { flex: 1, padding: 16, paddingRight: 8 },
  category: { color: colors.accent, fontSize: 12, fontWeight: '700', marginBottom: 6, letterSpacing: 0.3 },
  title: { color: colors.text, fontSize: 16, fontWeight: '700', lineHeight: 22 },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 4 },
  metaText: { color: colors.textMuted, fontSize: 12 },
  bookmark: { paddingTop: 16, paddingHorizontal: 14 },
});
