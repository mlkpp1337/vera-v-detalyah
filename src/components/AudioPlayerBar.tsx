import React from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { useSettings, useThemedStyles } from '../context/Settings';
import { radius, type Theme } from '../theme/colors';
import type { PlayerError } from '../audio/useChapterPlayer';

/** Условия Bible Brain требуют показывать правообладателя записи и давать доступ к условиям использования. */
const TERMS_URL = 'https://www.faithcomesbyhearing.com/bible-brain/terms-conditions';

type Props = {
  title: string;
  playing: boolean;
  loading: boolean;
  error: PlayerError | null;
  rate: number;
  approx: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRate: () => void;
  onClose: () => void;
};

/** Плеер главы: прошлый и следующий стих, пауза, скорость и закрытие. */
export function AudioPlayerBar(p: Props) {
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const disabled = p.loading || !!p.error;
  const status = p.error ? t(p.error === 'none' ? 'audio.none' : 'audio.network') : p.approx ? t('audio.approx') : null;
  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={s.info}>
          <Text style={s.title} numberOfLines={1}>
            {p.title}
          </Text>
          <Pressable onPress={() => Linking.openURL(TERMS_URL).catch(() => undefined)} hitSlop={6}>
            <Text style={s.sub} numberOfLines={1}>
              {status ?? t('audio.credit')}
            </Text>
          </Pressable>
        </View>
        <Pressable onPress={p.onPrev} disabled={disabled} hitSlop={6} style={s.icon} accessibilityLabel={t('audio.prev')}>
          <Ionicons name="play-skip-back" size={20} color={disabled ? theme_.textMuted : theme_.text} />
        </Pressable>
        <Pressable onPress={p.onToggle} disabled={disabled} style={s.play} accessibilityLabel={t(p.playing ? 'audio.pause' : 'audio.play')}>
          {p.loading ? (
            <ActivityIndicator color={theme_.onAccent} />
          ) : (
            <Ionicons name={p.playing ? 'pause' : 'play'} size={24} color={theme_.onAccent} />
          )}
        </Pressable>
        <Pressable onPress={p.onNext} disabled={disabled} hitSlop={6} style={s.icon} accessibilityLabel={t('audio.next')}>
          <Ionicons name="play-skip-forward" size={20} color={disabled ? theme_.textMuted : theme_.text} />
        </Pressable>
        <Pressable onPress={p.onRate} style={s.rate} accessibilityLabel={t('audio.speed')}>
          <Text style={s.rateText} numberOfLines={1}>
            {`${p.rate}×`}
          </Text>
        </Pressable>
        <Pressable onPress={p.onClose} hitSlop={8} style={s.icon} accessibilityLabel={t('audio.close')}>
          <Ionicons name="close" size={22} color={theme_.text} />
        </Pressable>
      </View>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  card: {
    marginHorizontal: 10,
    marginBottom: 8,
    paddingVertical: 8,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: radius.pill,
    backgroundColor: t.card,
    borderWidth: 1,
    borderColor: t.accentBorder,
  },
  row: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4 },
  info: { flex: 1, minWidth: 0, marginRight: 4 },
  title: { color: t.text, fontSize: 15, fontWeight: '800' as const },
  sub: { color: t.textMuted, fontSize: 11, marginTop: 1 },
  icon: { width: 36, height: 40, alignItems: 'center' as const, justifyContent: 'center' as const },
  play: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: t.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  rate: {
    minWidth: 46,
    height: 32,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: t.accentSoft,
    borderWidth: 1,
    borderColor: t.accentBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  rateText: { color: t.accent, fontSize: 13, fontWeight: '800' as const },
});
