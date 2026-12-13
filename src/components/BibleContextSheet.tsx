import React from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { useSettings, useThemedStyles } from '../context/Settings';
import { getBookContext, partFor } from '../bible/context';
import { radius, type Theme } from '../theme/colors';

type Props = {
  visible: boolean;
  onClose: () => void;
  bookNr: number;
  bookName: string;
  chapter: number;
};

/** Мини-справка к главе: кто и кому писал, что происходило вокруг и главная мысль отрывка. */
export function BibleContextSheet({ visible, onClose, bookNr, bookName, chapter }: Props) {
  const insets = useSafeAreaInsets();
  const { t, lang, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const ctx = getBookContext(lang, bookNr);
  if (!ctx) return null;
  const part = partFor(ctx, chapter);
  const rows: [string, string][] = [
    [t('bible.ctxAuthor'), ctx.author],
    [t('bible.ctxAudience'), ctx.audience],
    [t('bible.ctxWhen'), ctx.when],
    [t('bible.ctxSetting'), ctx.setting],
  ];
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel={t('bible.ctxClose')} />
      <View style={[s.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={s.handle} />
        <View style={s.head}>
          <Ionicons name="information-circle" size={22} color={theme_.accent} />
          <Text style={s.title} numberOfLines={2}>
            {bookName} {chapter} · {t('bible.context')}
          </Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel={t('bible.ctxClose')}>
            <Ionicons name="close" size={22} color={theme_.textSecondary} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: 8 }}>
          {part ? (
            <View style={s.partBox}>
              <Text style={s.partLabel}>
                {part.from === part.to ? t('bible.ctxPartOne', { a: part.from }) : t('bible.ctxPart', { a: part.from, b: part.to })}
              </Text>
              <Text style={s.partText}>{part.text}</Text>
            </View>
          ) : null}
          <Text style={s.label}>{t('bible.ctxIdea')}</Text>
          <Text style={s.idea}>{ctx.idea}</Text>
          {rows.map(([k, v]) => (
            <View key={k} style={s.row}>
              <Text style={s.label}>{k}</Text>
              <Text style={s.value}>{v}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const makeStyles = (t: Theme) => ({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    maxHeight: '78%' as const,
    backgroundColor: t.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: t.cardBorder,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  handle: { alignSelf: 'center' as const, width: 40, height: 4, borderRadius: 2, backgroundColor: t.cardBorder, marginBottom: 10 },
  head: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginBottom: 12 },
  title: { flex: 1, color: t.text, fontSize: 17, fontWeight: '800' as const },
  partBox: {
    backgroundColor: t.accentSoft,
    borderWidth: 1,
    borderColor: t.accentBorder,
    borderRadius: radius.card,
    padding: 12,
    marginBottom: 14,
  },
  partLabel: { color: t.accent, fontSize: 12, fontWeight: '800' as const, marginBottom: 4 },
  partText: { color: t.text, fontSize: 15, lineHeight: 22 },
  label: { color: t.accent, fontSize: 12, fontWeight: '800' as const, marginBottom: 3 },
  idea: { color: t.text, fontSize: 15, lineHeight: 22, marginBottom: 12 },
  row: { marginBottom: 10 },
  value: { color: t.textSecondary, fontSize: 14, lineHeight: 20 },
});
