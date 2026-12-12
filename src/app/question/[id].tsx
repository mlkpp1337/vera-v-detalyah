import React from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { HorizonLine } from '../../components/HorizonLine';
import { Badge } from '../../components/Badge';
import { ScriptureBlock } from '../../components/ScriptureBlock';
import { useAppData } from '../../context/AppData';
import { categoryLabel, type Question } from '../../types';
import { colors, radius } from '../../theme/colors';

function buildShareText(q: Question): string {
  return [
    `❓ ${q.title}`,
    '',
    `💡 Суть за 15 секунд:`,
    q.summary,
    '',
    `📖 «${q.scripture.text}»`,
    `— ${q.scripture.reference}`,
    '',
    'Вера в деталях · Глубже в суть Писания',
    q.tiktokUrl ? `🎬 Видео: ${q.tiktokUrl}` : '',
  ]
    .filter((line, i, arr) => !(line === '' && i === arr.length - 1))
    .join('\n');
}

export default function QuestionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { getQuestion, isBookmarked, toggleBookmark } = useAppData();
  const q = typeof id === 'string' ? getQuestion(id) : undefined;

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!q) {
    return (
      <View style={[styles.root, styles.center]}>
        <NightSky variant="graphite" />
        <Text style={styles.h1}>Разбор не найден</Text>
        <Pressable onPress={back} style={[styles.action, { marginTop: 20, flex: 0, paddingHorizontal: 24 }]}>
          <Text style={styles.actionText}>Назад</Text>
        </Pressable>
      </View>
    );
  }

  const saved = isBookmarked(q.id);

  const share = () => {
    Share.share({ message: buildShareText(q), title: q.title }).catch(() => undefined);
  };

  const openVideo = () => {
    if (q.tiktokUrl) Linking.openURL(q.tiktokUrl).catch(() => undefined);
  };

  return (
    <View style={styles.root}>
      <NightSky variant="warm" glowY={0.18} />

      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={back} hitSlop={10} style={styles.iconBtn} accessibilityLabel="Назад">
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 }}>
        <Badge label={categoryLabel(q.category)} />
        <Text style={styles.h1}>{q.title}</Text>
        <View style={styles.meta}>
          <Ionicons name="time-outline" size={14} color={colors.textMuted} />
          <Text style={styles.metaText}>{q.readMinutes} мин чтения</Text>
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryHead}>
            <Ionicons name="flash" size={16} color={colors.accent} />
            <Text style={styles.summaryLabel}>СУТЬ ЗА 15 СЕКУНД</Text>
          </View>
          <Text style={styles.summaryText}>{q.summary}</Text>
        </View>

        <ScriptureBlock scripture={q.scripture} title="МЕСТО ИЗ ПИСАНИЯ" />

        <HorizonLine faded style={{ marginTop: 26, marginBottom: 6 }} />
        <Text style={styles.sectionLabel}>Разбор в деталях</Text>

        {q.sections.map((s, i) => (
          <View key={i} style={styles.section}>
            <Text style={styles.h2}>
              <Text style={{ color: colors.accent }}>{String(i + 1).padStart(2, '0')} · </Text>
              {s.heading}
            </Text>
            {s.paragraphs.map((p, j) => (
              <Text key={j} style={styles.p}>
                {p}
              </Text>
            ))}
            {s.scripture && <ScriptureBlock scripture={s.scripture} />}
          </View>
        ))}

        <HorizonLine faded style={{ marginTop: 28, marginBottom: 14 }} />
        <Text style={styles.signature}>Проверено при поддержке пастора В. А. Арсентьева, ц. „Освобождение“</Text>
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable onPress={() => toggleBookmark(q.id)} style={[styles.action, saved && styles.actionActive]}>
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={18} color={saved ? colors.accent : colors.text} />
          <Text style={[styles.actionText, saved && { color: colors.accent }]}>{saved ? 'Сохранено' : 'В закладки'}</Text>
        </Pressable>
        <Pressable onPress={share} style={styles.action}>
          <Ionicons name="share-outline" size={18} color={colors.text} />
          <Text style={styles.actionText}>Поделиться</Text>
        </Pressable>
        {q.tiktokUrl ? (
          <Pressable onPress={openVideo} style={[styles.action, styles.actionPrimary]}>
            <Ionicons name="logo-tiktok" size={18} color="#0F141D" />
            <Text style={[styles.actionText, { color: '#0F141D' }]}>Видео</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  topBar: { paddingHorizontal: 12, paddingBottom: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 20, 29, 0.6)',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  h1: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 33,
    marginTop: 14,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowRadius: 8,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10 },
  metaText: { color: colors.textMuted, fontSize: 13 },
  summary: {
    marginTop: 20,
    backgroundColor: 'rgba(23, 30, 43, 0.94)',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
  },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  summaryLabel: { color: colors.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  summaryText: { color: colors.text, fontSize: 16, lineHeight: 25 },
  sectionLabel: { color: colors.text, fontSize: 21, fontWeight: '800', marginTop: 10 },
  section: { marginTop: 20 },
  h2: { color: colors.text, fontSize: 17, fontWeight: '800', lineHeight: 24, marginBottom: 8 },
  p: { color: colors.textSecondary, fontSize: 16, lineHeight: 26, marginBottom: 10 },
  signature: { color: 'rgba(255,255,255,0.5)', fontSize: 12, textAlign: 'center', lineHeight: 18 },
  actions: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: 'rgba(11, 16, 25, 0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  action: {
    flex: 1,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: colors.card,
  },
  actionActive: { borderColor: colors.accent, backgroundColor: 'rgba(245,166,35,0.12)' },
  actionPrimary: { backgroundColor: colors.accent, borderColor: colors.accent },
  actionText: { color: colors.text, fontSize: 14, fontWeight: '700' },
});
