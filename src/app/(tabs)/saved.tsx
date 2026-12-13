import React, { useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { NightSky } from '../../components/NightSky';
import { HorizonLine } from '../../components/HorizonLine';
import { GlowFigure } from '../../components/GlowFigure';
import { QuestionCard } from '../../components/QuestionCard';
import { useAppData } from '../../context/AppData';
import { useSettings, useThemedStyles } from '../../context/Settings';
import type { Question } from '../../types';
import { radius, type Theme } from '../../theme/colors';

export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { bookmarks, getQuestion } = useAppData();
  const saved = useMemo(
    () => bookmarks.map(getQuestion).filter((q): q is Question => q !== undefined),
    [bookmarks, getQuestion],
  );

  return (
    <View style={s.root}>
      <NightSky variant="graphite" glowY={0.5} />
      <FlatList
        data={saved}
        keyExtractor={(q) => q.id}
        renderItem={({ item }) => <QuestionCard question={item} />}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 32, flexGrow: 1 }}
        ListHeaderComponent={
          <View>
            <Text style={s.h1}>{t('saved.title')}</Text>
            <Text style={s.sub}>{t('saved.sub')}</Text>
            <HorizonLine faded style={{ marginVertical: 16 }} />
          </View>
        }
        ListEmptyComponent={
          <View style={s.empty}>
            {theme_.dark && (
              <View style={s.scene}>
                <GlowFigure height={84} />
                <HorizonLine />
                <View style={{ transform: [{ scaleY: -1 }], marginTop: -2 }}>
                  <GlowFigure height={84} opacity={0.12} />
                </View>
              </View>
            )}
            <Text style={s.emptyTitle}>{t('saved.emptyTitle')}</Text>
            <Text style={s.emptyText}>{t('saved.emptyText')}</Text>
            <Pressable style={s.button} onPress={() => router.navigate('/')}>
              <Ionicons name="compass-outline" size={18} color={theme_.onAccent} />
              <Text style={s.buttonText}>{t('saved.find')}</Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  h1: { color: t.text, fontSize: 28, fontWeight: '800' as const },
  sub: { color: t.textSecondary, fontSize: 14, marginTop: 4 },
  empty: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, paddingBottom: 40 },
  scene: { width: '100%' as const, alignItems: 'center' as const, marginBottom: 12 },
  emptyTitle: { color: t.text, fontSize: 20, fontWeight: '800' as const, marginTop: 8 },
  emptyText: { color: t.textSecondary, fontSize: 14, lineHeight: 21, textAlign: 'center' as const, marginTop: 8, paddingHorizontal: 24 },
  button: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginTop: 20,
    backgroundColor: t.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  buttonText: { color: t.onAccent, fontWeight: '800' as const, fontSize: 15 },
});
