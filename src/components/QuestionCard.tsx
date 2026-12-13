import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { radius, type Theme } from '../theme/colors';
import type { Question } from '../types';
import { useAppData } from '../context/AppData';
import { useSettings, useThemedStyles } from '../context/Settings';

export function QuestionCard({ question }: { question: Question }) {
  const { isBookmarked, toggleBookmark } = useAppData();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const saved = isBookmarked(question.id);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/question/[id]', params: { id: question.id } })}
      style={({ pressed }) => [s.card, pressed && s.pressed]}
    >
      <View style={s.accentBar} />
      <View style={s.body}>
        <Text style={s.category}>{t(`cat.${question.category}`)}</Text>
        <Text style={s.title}>{question.title}</Text>
        <View style={s.meta}>
          <Ionicons name="time-outline" size={14} color={theme_.textMuted} />
          <Text style={s.metaText}>
            {question.readMinutes} {t('common.min')}
          </Text>
          {question.tiktokUrl ? (
            <>
              <Ionicons name="play-circle-outline" size={14} color={theme_.textMuted} style={{ marginLeft: 10 }} />
              <Text style={s.metaText}>{t('common.video')}</Text>
            </>
          ) : null}
        </View>
      </View>
      <Pressable hitSlop={12} onPress={() => toggleBookmark(question.id)} style={s.bookmark} accessibilityLabel={t('q.bookmark')}>
        <Ionicons
          name={saved ? 'bookmark' : 'bookmark-outline'}
          size={22}
          color={saved ? theme_.accent : theme_.textSecondary}
        />
      </Pressable>
    </Pressable>
  );
}

const makeStyles = (t: Theme) => ({
  card: {
    flexDirection: 'row' as const,
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    marginBottom: 12,
    overflow: 'hidden' as const,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  accentBar: { width: 3, backgroundColor: t.accent, opacity: 0.85 },
  body: { flex: 1, padding: 16, paddingRight: 8 },
  category: { color: t.accent, fontSize: 12, fontWeight: '700' as const, marginBottom: 6, letterSpacing: 0.3 },
  title: { color: t.text, fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
  meta: { flexDirection: 'row' as const, alignItems: 'center' as const, marginTop: 10, gap: 4 },
  metaText: { color: t.textMuted, fontSize: 12 },
  bookmark: { paddingTop: 16, paddingHorizontal: 14 },
});
