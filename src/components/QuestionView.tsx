import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from './Badge';
import { HorizonLine } from './HorizonLine';
import { ScriptureBlock } from './ScriptureBlock';
import { useSettings, useThemedStyles } from '../context/Settings';
import { radius, type Theme } from '../theme/colors';
import type { Question } from '../types';

/** Тело разбора — общее для экрана вопроса и предпросмотра в админке. */
export function QuestionView({ q }: { q: Question }) {
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  return (
    <View>
      <Badge label={t(`cat.${q.category}`)} />
      <Text style={s.h1}>{q.title}</Text>
      <View style={s.meta}>
        <Ionicons name="time-outline" size={14} color={theme_.textMuted} />
        <Text style={s.metaText}>
          {q.readMinutes} {t('common.minRead')}
        </Text>
      </View>

      <View style={s.summary}>
        <View style={s.summaryHead}>
          <Ionicons name="flash" size={16} color={theme_.accent} />
          <Text style={s.summaryLabel}>{t('q.summary')}</Text>
        </View>
        <Text style={s.summaryText}>{q.summary}</Text>
      </View>

      <ScriptureBlock scripture={q.scripture} title={t('q.scripture')} />

      <HorizonLine faded style={{ marginTop: 26, marginBottom: 6 }} />
      <Text style={s.sectionLabel}>{t('q.details')}</Text>

      {q.sections.map((sec, i) => (
        <View key={i} style={s.section}>
          <Text style={s.h2}>
            <Text style={{ color: theme_.accent }}>{String(i + 1).padStart(2, '0')} · </Text>
            {sec.heading}
          </Text>
          {sec.paragraphs.map((p, j) => (
            <Text key={j} style={s.p}>
              {p}
            </Text>
          ))}
          {sec.scripture && <ScriptureBlock scripture={sec.scripture} />}
        </View>
      ))}

      <HorizonLine faded style={{ marginTop: 28, marginBottom: 14 }} />
      <Text style={s.signature}>{t('support.short')}</Text>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  h1: { color: t.text, fontSize: 26, fontWeight: '800' as const, lineHeight: 33, marginTop: 14 },
  meta: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4, marginTop: 10 },
  metaText: { color: t.textMuted, fontSize: 13 },
  summary: {
    marginTop: 20,
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 16,
  },
  summaryHead: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, marginBottom: 8 },
  summaryLabel: { color: t.accent, fontSize: 12, fontWeight: '800' as const, letterSpacing: 1 },
  summaryText: { color: t.text, fontSize: 16, lineHeight: 25 },
  sectionLabel: { color: t.text, fontSize: 21, fontWeight: '800' as const, marginTop: 10 },
  section: { marginTop: 20 },
  h2: { color: t.text, fontSize: 17, fontWeight: '800' as const, lineHeight: 24, marginBottom: 8 },
  p: { color: t.textSecondary, fontSize: 16, lineHeight: 26, marginBottom: 10 },
  signature: { color: t.textMuted, fontSize: 12, textAlign: 'center' as const, lineHeight: 18 },
});
