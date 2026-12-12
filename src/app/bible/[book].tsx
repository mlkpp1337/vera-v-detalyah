import React from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NightSky } from '../../components/NightSky';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { useBible } from '../../bible/useBible';
import type { Theme } from '../../theme/colors';

export default function ChaptersScreen() {
  const { book } = useLocalSearchParams<{ book: string }>();
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { data } = useBible();
  const b = data?.books.find((x) => x.nr === Number(book));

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
          ListHeaderComponent={<Text style={s.label}>{t('bible.chapters')}</Text>}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 24 }}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [s.cell, pressed && { opacity: 0.6 }]}
              onPress={() => router.push({ pathname: '/bible/read', params: { book: String(b.nr), chapter: String(item) } })}
            >
              <Text style={s.cellText}>{item}</Text>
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
});
