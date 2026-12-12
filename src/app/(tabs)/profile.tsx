import React from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { requestAddWidget } from '../../widgets/bridge';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { HorizonLine } from '../../components/HorizonLine';
import { useAuth } from '../../context/Auth';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { useStreak } from '../../context/Streak';
import { installedTranslations } from '../../bible/store';
import { QUALIFY_SECONDS } from '../../services/streak';
import { LANGS } from '../../i18n/strings';
import { radius, THEME_NAMES, themes, type Theme } from '../../theme/colors';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_, lang, setLang, theme, setTheme, translation } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { available, profile, isAdmin, signOut } = useAuth();
  const { stats, sessionSeconds } = useStreak();
  const week = t('week.short').split(',');
  const translationName = installedTranslations().find((x) => x.id === translation)?.name ?? translation;
  const minutesLeft = Math.max(1, Math.ceil((QUALIFY_SECONDS - sessionSeconds) / 60));

  const shareStreak = () => {
    Share.share({ message: t('profile.shareText', { n: stats.current, b: stats.best }) }).catch(() => undefined);
  };

  const addWidget = async () => {
    const result = await requestAddWidget();
    if (result === 'pinned') Alert.alert(t('profile.addWidget'), t('profile.widgetConfirm'));
    else if (result === 'expo-go') Alert.alert(t('profile.addWidget'), t('profile.widgetExpoGo'));
    else
      Alert.alert(
        t('profile.addWidget'),
        Platform.OS === 'ios' ? t('profile.widgetIosSteps') : t('profile.widgetAndroidSteps'),
      );
  };

  return (
    <View style={s.root}>
      <NightSky variant="graphite" glowY={0.2} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 40 }}>
        <Text style={s.h1}>{t('profile.title')}</Text>

        <View style={s.card}>
          <View style={s.row}>
            <View style={s.avatar}>
              <Ionicons name="person" size={22} color={theme_.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{profile?.displayName || profile?.email || t('profile.guest')}</Text>
              {profile?.email && profile.displayName ? <Text style={s.small}>{profile.email}</Text> : null}
              {isAdmin && <Text style={s.adminTag}>{t('profile.admin')}</Text>}
            </View>
          </View>
          {profile ? (
            <Pressable style={s.outlineBtn} onPress={signOut}>
              <Ionicons name="log-out-outline" size={18} color={theme_.text} />
              <Text style={s.outlineText}>{t('profile.signOut')}</Text>
            </Pressable>
          ) : (
            <Pressable style={s.primaryBtn} onPress={() => router.push('/auth')}>
              <Ionicons name="log-in-outline" size={18} color={theme_.onAccent} />
              <Text style={s.primaryText}>{t('profile.signIn')}</Text>
            </Pressable>
          )}
          {!available && <Text style={s.hint}>{t('auth.notConfigured')}</Text>}
        </View>

        <View style={[s.card, s.streakCard]}>
          <View style={s.streakTop}>
            <Text style={s.streakNum}>{stats.current}</Text>
            <Text style={s.streakLabel}>{t('profile.streakTitle')}</Text>
          </View>
          <View style={s.week}>
            {stats.last7.map((d) => (
              <View key={d.key} style={s.day}>
                <Ionicons name={d.done ? 'star' : 'star-outline'} size={20} color={d.done ? theme_.accent : theme_.textMuted} />
                <Text style={s.dayText}>{week[d.weekday]}</Text>
              </View>
            ))}
          </View>
          <HorizonLine faded color={theme_.accent} style={{ marginVertical: 12 }} />
          <View style={s.statsRow}>
            <View style={s.stat}>
              <Text style={s.statNum}>{stats.best}</Text>
              <Text style={s.small}>{t('profile.streakBest')}</Text>
            </View>
            <View style={s.stat}>
              <Text style={s.statNum}>{stats.total}</Text>
              <Text style={s.small}>{t('profile.streakTotal')}</Text>
            </View>
          </View>
          <Text style={s.hint}>
            {stats.todayDone ? t('profile.todayDone') : t('profile.todayLeft', { m: minutesLeft })}
          </Text>
          <Text style={s.hint}>{t('profile.streakHint')}</Text>
          <Pressable style={s.outlineBtn} onPress={shareStreak}>
            <Ionicons name="share-social-outline" size={18} color={theme_.text} />
            <Text style={s.outlineText}>{t('profile.shareStreak')}</Text>
          </Pressable>
        </View>

        <Text style={s.section}>{t('profile.settings')}</Text>

        <View style={s.card}>
          <Text style={s.label}>{t('profile.language')}</Text>
          <View style={s.segment}>
            {LANGS.map((l) => (
              <Pressable key={l.id} onPress={() => setLang(l.id)} style={[s.segItem, lang === l.id && s.segActive]}>
                <Text style={[s.segText, lang === l.id && s.segTextActive]}>{l.label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[s.label, { marginTop: 18 }]}>{t('profile.theme')}</Text>
          <View style={s.themes}>
            {THEME_NAMES.map((n) => (
              <Pressable key={n} onPress={() => setTheme(n)} style={[s.themeItem, theme === n && s.themeActive]}>
                <View style={[s.swatch, { backgroundColor: themes[n].background, borderColor: themes[n].accent }]}>
                  {n === 'sky' && <Ionicons name="star" size={12} color="#F5A623" />}
                </View>
                <Text style={[s.segText, s.themeText, theme === n && s.segTextActive]} numberOfLines={2}>
                  {t(`theme.${n}`)}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable style={s.linkRow} onPress={() => router.push('/bible/translations')}>
            <Ionicons name="book-outline" size={20} color={theme_.accent} />
            <View style={{ flex: 1 }}>
              <Text style={s.linkText}>{t('profile.bibleTranslation')}</Text>
              <Text style={s.small}>{translationName}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme_.textMuted} />
          </Pressable>

          <Pressable style={s.linkRow} onPress={() => router.push('/about')}>
            <Ionicons name="information-circle-outline" size={20} color={theme_.accent} />
            <Text style={[s.linkText, { flex: 1 }]}>{t('profile.about')}</Text>
            <Ionicons name="chevron-forward" size={18} color={theme_.textMuted} />
          </Pressable>
        </View>

        <View style={s.card}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Ionicons name="apps-outline" size={20} color={theme_.accent} />
            <Text style={[s.small, { flex: 1 }]}>{t('profile.widgetHint')}</Text>
          </View>
          <Pressable style={s.primaryBtn} onPress={addWidget}>
            <Ionicons name="add-circle-outline" size={18} color={theme_.onAccent} />
            <Text style={s.primaryText}>{t('profile.addWidget')}</Text>
          </Pressable>
        </View>

        <Text style={s.footer}>{t('support.short')}</Text>
      </ScrollView>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  h1: { color: t.text, fontSize: 28, fontWeight: '800' as const, marginBottom: 16 },
  card: {
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 16,
    marginBottom: 14,
  },
  row: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.accentSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  name: { color: t.text, fontSize: 17, fontWeight: '800' as const },
  small: { color: t.textSecondary, fontSize: 13, lineHeight: 18 },
  adminTag: { color: t.accent, fontSize: 12, fontWeight: '800' as const, marginTop: 2 },
  hint: { color: t.textMuted, fontSize: 12, lineHeight: 17, marginTop: 8, textAlign: 'center' as const },
  primaryBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  primaryText: { color: t.onAccent, fontSize: 15, fontWeight: '800' as const },
  outlineBtn: {
    marginTop: 14,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.cardBorder,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  outlineText: { color: t.text, fontSize: 14, fontWeight: '700' as const },
  streakCard: { borderColor: t.accentBorder },
  streakTop: { alignItems: 'center' as const },
  streakNum: { color: t.text, fontSize: 44, fontWeight: '900' as const, marginTop: 2 },
  streakLabel: { color: t.textSecondary, fontSize: 14, fontWeight: '600' as const },
  week: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, marginTop: 16 },
  day: { alignItems: 'center' as const, gap: 4, flex: 1 },
  dayText: { color: t.textMuted, fontSize: 11 },
  statsRow: { flexDirection: 'row' as const },
  stat: { flex: 1, alignItems: 'center' as const },
  statNum: { color: t.text, fontSize: 22, fontWeight: '800' as const },
  section: { color: t.text, fontSize: 20, fontWeight: '800' as const, marginTop: 8, marginBottom: 12 },
  label: { color: t.textSecondary, fontSize: 13, fontWeight: '700' as const, marginBottom: 8 },
  segment: { flexDirection: 'row' as const, gap: 8 },
  segItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.cardBorder,
    alignItems: 'center' as const,
    backgroundColor: t.inputBg,
  },
  segActive: { borderColor: t.accent, backgroundColor: t.accentSoft },
  segText: { color: t.textSecondary, fontSize: 13, fontWeight: '600' as const },
  segTextActive: { color: t.accent },
  // Сетка 2×2: в ряд по четыре длинные названия («Звёздное небо», «Жұлдызды аспан») рвались посреди слова.
  themes: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  themeText: { flex: 1 },
  themeItem: {
    flexBasis: '47%' as const,
    flexGrow: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.cardBorder,
    backgroundColor: t.inputBg,
  },
  themeActive: { borderColor: t.accent, backgroundColor: t.accentSoft },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  linkRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: t.cardBorder,
  },
  linkText: { color: t.text, fontSize: 15, fontWeight: '700' as const },
  footer: { color: t.textMuted, fontSize: 12, textAlign: 'center' as const, marginTop: 10, lineHeight: 18 },
});
