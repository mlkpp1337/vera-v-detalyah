import React from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../components/NightSky';
import { HorizonLine } from '../components/HorizonLine';
import { Badge } from '../components/Badge';
import { ScreenHeader } from '../components/ScreenHeader';
import { config } from '../config';
import { useSettings, useThemedStyles } from '../context/Settings';
import { radius, type Theme } from '../theme/colors';

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const openTikTok = () => {
    if (config.tiktokChannelUrl) Linking.openURL(config.tiktokChannelUrl).catch(() => undefined);
  };

  return (
    <View style={s.root}>
      <NightSky variant="warm" glowY={0.2} />
      <ScreenHeader />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 48 }} keyboardShouldPersistTaps="handled">
          <Badge label={t('about.badge')} />
          <Text style={s.h1}>{t('app.name')}</Text>
          <Text style={s.p}>{t('about.text')}</Text>

          <HorizonLine faded color={theme_.accent} style={{ marginVertical: 20 }} />

          <View style={[s.card, s.supportCard]}>
            <View style={s.supportIcon}>
              <Ionicons name="book-outline" size={22} color={theme_.accent} />
            </View>
            <Text style={s.cardTitle}>{t('support.title')}</Text>
            <Text style={s.supportText}>{t('support.text')}</Text>
          </View>

          <Pressable
            onPress={openTikTok}
            disabled={!config.tiktokChannelUrl}
            style={({ pressed }) => [s.secondary, !config.tiktokChannelUrl && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="logo-tiktok" size={18} color={theme_.text} />
            <Text style={s.secondaryText}>{t('about.tiktok')}</Text>
          </Pressable>
          {!config.tiktokChannelUrl && <Text style={s.hint}>{t('about.tiktokSoon')}</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  h1: { color: t.text, fontSize: 30, fontWeight: '800' as const, marginTop: 14 },
  p: { color: t.textSecondary, fontSize: 15, lineHeight: 24, marginTop: 10 },
  card: {
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 18,
    marginBottom: 16,
  },
  supportCard: { borderColor: t.accentBorder, alignItems: 'center' as const },
  supportIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: t.accentBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 10,
    backgroundColor: t.accentSoft,
  },
  cardTitle: { color: t.text, fontSize: 17, fontWeight: '800' as const },
  cardSub: { color: t.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 6 },
  supportText: { color: t.textSecondary, fontSize: 14, lineHeight: 22, textAlign: 'center' as const, marginTop: 8 },
  input: {
    minHeight: 96,
    marginTop: 14,
    color: t.text,
    fontSize: 15,
    lineHeight: 21,
    backgroundColor: t.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 12,
  },
  primary: {
    marginTop: 12,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  primaryText: { color: t.onAccent, fontSize: 15, fontWeight: '800' as const },
  secondary: {
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.cardBorder,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: t.overlay,
  },
  secondaryText: { color: t.text, fontSize: 15, fontWeight: '700' as const },
  hint: { color: t.textMuted, fontSize: 12, textAlign: 'center' as const, marginTop: 8 },
});
