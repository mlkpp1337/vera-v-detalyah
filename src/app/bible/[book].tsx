import React from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { Text } from '../../components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NightSky } from '../../components/NightSky';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { useBible } from '../../bible/useBible';
import { getBookContext } from '../../bible/context';
import type { Theme } from '../../theme/colors';

export default function ChaptersScreen() {
  const { book } = useLocalSearchParams<{ book: string }>();
  const insets = useSafeAreaInsets();
  const { t, theme_, lang } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { data } = useBible();
  const b = data?.books.find((x) => x.nr === Number(book));
  const ctx = b ? getBookContext(lang, b.nr) : null;

  return (
    <View style={s.root}>
      <NightSky variant="warm" glowY={0.15} />
      <ScreenHeader title={b?.name ?? ''} />
      {!b ? (
        <ActivityIndicator color={theme_.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={b.chapters.map((_, i) => i + 1)}
          keyExtractor={(n) => String(n)}
          numColumns={5}
          ListHeaderComponent={
            <View>
              {ctx ? (
                <View style={s.intro}>
                  <Text style={s.introLabel}>{t('bible.ctxIdea')}</Text>
                  <Text style={s.introText}>{ctx.idea}</Text>
                  <Text style={s.introMeta}>
                    {t('bible.ctxAuthor')}: {ctx.author}
                  </Text>
                </View>
              ) : null}
              <Text style={s.label}>{t('bible.chapters')}</Text>
            </View>
          }
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 24 }}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [s.cell, pressed && { opacity: 0.6 }]}
              onPress={() => router.push({ pathname: '/bible/read', params: { book: String(b.nr), chapter: String(item) } })}
            >
              <Text style={s.cellText} numberOfLines={1} adjustsFontSizeToFit>{item}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  label: { color: t.accent, fontSize: 13, fontWeight: '800' as const, letterSpacing: 1, margin: 6, marginBottom: 10 },
  cell: {
    flex: 1 / 5,
    aspectRatio: 1,
    margin: 5,
    borderRadius: 14,
    backgroundColor: t.cardTranslucent,
    borderWidth: 1,
    borderColor: t.cardBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  cellText: { color: t.text, fontSize: 17, fontWeight: '700' as const },
  intro: {
    margin: 5,
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: t.cardTranslucent,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  introLabel: { color: t.accent, fontSize: 12, fontWeight: '800' as const, marginBottom: 4 },
  introText: { color: t.text, fontSize: 15, lineHeight: 22 },
  introMeta: { color: t.textSecondary, fontSize: 13, marginTop: 8 },
});
