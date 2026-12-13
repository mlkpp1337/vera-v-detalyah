import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, SectionList, View } from 'react-native';
import { Text } from '../../components/Text';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { HorizonLine } from '../../components/HorizonLine';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { useBible } from '../../bible/useBible';
import { testamentOf, type BibleBook, type Testament } from '../../bible/types';
import { radius, type Theme } from '../../theme/colors';

const ORDER: Testament[] = ['ot', 'deutero', 'nt'];

export default function BibleScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_, lastRead } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { data, loading, error } = useBible();

  const sections = useMemo(() => {
    if (!data) return [];
    const groups: Record<Testament, BibleBook[]> = { ot: [], nt: [], deutero: [] };
    data.books.forEach((b) => groups[testamentOf(b.nr)].push(b));
    const title = { ot: t('bible.ot'), nt: t('bible.nt'), deutero: t('bible.deutero') };
    return ORDER.filter((k) => groups[k].length > 0).map((k) => ({ key: k, title: title[k], data: groups[k] }));
  }, [data, t]);

  const continueBook = lastRead && data?.books.find((b) => b.nr === lastRead.book);

  return (
    <View style={s.root}>
      <NightSky variant="warm" glowY={0.1} />
      {loading || !data ? (
        <View style={s.center}>
          {error ? (
            <Text style={s.muted}>{t('bible.loadError')}</Text>
          ) : (
            <>
              <ActivityIndicator color={theme_.accent} />
              <Text style={[s.muted, { marginTop: 10 }]}>{t('bible.loadingText')}</Text>
            </>
          )}
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(b) => String(b.nr)}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 32 }}
          ListHeaderComponent={
            <View>
              <Text style={s.h1}>{t('bible.title')}</Text>
              <Pressable style={s.translation} onPress={() => router.push('/bible/translations')}>
                <Ionicons name="language-outline" size={18} color={theme_.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={s.small}>{t('bible.translation')}</Text>
                  <Text style={s.translationName}>{data.name}</Text>
                </View>
                <Ionicons name="chevron-down" size={18} color={theme_.textMuted} />
              </Pressable>
              {continueBook && lastRead && (
                <Pressable
                  style={s.continue}
                  onPress={() =>
                    router.push({ pathname: '/bible/read', params: { book: String(lastRead.book), chapter: String(lastRead.chapter) } })
                  }
                >
                  <Ionicons name="bookmark" size={18} color={theme_.onAccent} />
                  <Text style={s.continueText}>
                    {t('bible.continue')}: {continueBook.name} {lastRead.chapter}
                  </Text>
                </Pressable>
              )}
              <HorizonLine faded style={{ marginVertical: 12 }} />
            </View>
          }
          renderSectionHeader={({ section }) => <Text style={s.section}>{section.title}</Text>}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [s.book, pressed && { opacity: 0.7 }]}
              onPress={() => router.push({ pathname: '/bible/[book]', params: { book: String(item.nr) } })}
            >
              <Text style={s.bookName}>{item.name}</Text>
              <Text style={s.muted}>{item.chapters.length}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme_.textMuted} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, padding: 24 },
  h1: { color: t.text, fontSize: 28, fontWeight: '800' as const, marginBottom: 14 },
  small: { color: t.textMuted, fontSize: 12 },
  muted: { color: t.textMuted, fontSize: 14, textAlign: 'center' as const },
  translation: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: t.cardTranslucent,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  translationName: { color: t.text, fontSize: 15, fontWeight: '700' as const },
  continue: {
    marginTop: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: t.accent,
  },
  continueText: { color: t.onAccent, fontSize: 15, fontWeight: '800' as const, flex: 1 },
  section: { color: t.accent, fontSize: 13, fontWeight: '800' as const, letterSpacing: 1, marginTop: 14, marginBottom: 8 },
  book: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 6,
    borderRadius: 12,
    backgroundColor: t.cardTranslucent,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  bookName: { flex: 1, color: t.text, fontSize: 16, fontWeight: '600' as const },
});
