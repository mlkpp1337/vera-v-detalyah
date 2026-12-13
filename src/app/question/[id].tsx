import React from 'react';
import { Linking, Pressable, ScrollView, Share, View } from 'react-native';
import { Text } from '../../components/Text';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { ScreenHeader } from '../../components/ScreenHeader';
import { QuestionView } from '../../components/QuestionView';
import { useAppData } from '../../context/AppData';
import { useSettings, useThemedStyles } from '../../context/Settings';
import type { Question } from '../../types';
import { radius, type Theme } from '../../theme/colors';

export default function QuestionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { getQuestion, isBookmarked, toggleBookmark } = useAppData();
  const q = typeof id === 'string' ? getQuestion(id) : undefined;

  if (!q) {
    return (
      <View style={s.root}>
        <NightSky variant="graphite" />
        <ScreenHeader />
        <Text style={s.notFound}>{t('q.notFound')}</Text>
      </View>
    );
  }

  const saved = isBookmarked(q.id);

  const shareText = (x: Question) =>
    [
      `❓ ${x.title}`,
      '',
      `💡 ${t('q.shareSummary')}`,
      x.summary,
      '',
      `📖 «${x.scripture.text}»`,
      `— ${x.scripture.reference}`,
      '',
      `${t('app.name')} · ${t('app.tagline')}`,
      ...(x.tiktokUrl ? [`🎬 ${x.tiktokUrl}`] : []),
    ].join('\n');

  return (
    <View style={s.root}>
      <NightSky variant={q.scene} glowY={0.18} />
      <ScreenHeader />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 }}>
        <QuestionView q={q} />
      </ScrollView>

      <View style={[s.actions, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable onPress={() => toggleBookmark(q.id)} style={[s.action, saved && s.actionActive]}>
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={18} color={saved ? theme_.accent : theme_.text} />
          <Text style={[s.actionText, saved && { color: theme_.accent }]}>{saved ? t('q.bookmarked') : t('q.bookmark')}</Text>
        </Pressable>
        <Pressable onPress={() => Share.share({ message: shareText(q), title: q.title }).catch(() => undefined)} style={s.action}>
          <Ionicons name="share-outline" size={18} color={theme_.text} />
          <Text style={s.actionText}>{t('q.share')}</Text>
        </Pressable>
        {q.tiktokUrl ? (
          <Pressable onPress={() => Linking.openURL(q.tiktokUrl!).catch(() => undefined)} style={[s.action, s.actionPrimary]}>
            <Ionicons name="logo-tiktok" size={18} color={theme_.onAccent} />
            <Text style={[s.actionText, { color: theme_.onAccent }]}>{t('q.video')}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  notFound: { color: t.text, fontSize: 20, fontWeight: '800' as const, textAlign: 'center' as const, marginTop: 60 },
  actions: {
    flexDirection: 'row' as const,
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: t.tabBar,
    borderTopWidth: 1,
    borderTopColor: t.tabBorder,
  },
  action: {
    flex: 1,
    height: 46,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.cardBorder,
    backgroundColor: t.card,
  },
  actionActive: { borderColor: t.accent, backgroundColor: t.accentSoft },
  actionPrimary: { backgroundColor: t.accent, borderColor: t.accent },
  actionText: { color: t.text, fontSize: 14, fontWeight: '700' as const },
});
