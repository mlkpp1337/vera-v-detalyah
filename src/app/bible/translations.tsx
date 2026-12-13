import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, SectionList, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { deleteTranslation, downloadTranslation, fetchCatalog, installedTranslations } from '../../bible/store';
import type { TranslationInfo } from '../../bible/types';
import { radius, type Theme } from '../../theme/colors';

export default function TranslationsScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_, translation, setTranslation, lang } = useSettings();
  const s = useThemedStyles(makeStyles);
  const [installed, setInstalled] = useState<TranslationInfo[]>(installedTranslations);
  const [catalog, setCatalog] = useState<TranslationInfo[] | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetchCatalog()
      .then(setCatalog)
      .catch(() => setCatalogError(true));
  }, []);

  const installedIds = useMemo(() => new Set(installed.map((x) => x.id)), [installed]);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (x: TranslationInfo) => !q || `${x.name} ${x.language} ${x.lang}`.toLowerCase().includes(q);
    // Переводы на языке приложения — первыми.
    const byLang = (a: TranslationInfo, b: TranslationInfo) => Number(b.lang === lang) - Number(a.lang === lang);
    const available = (catalog ?? []).filter((x) => !installedIds.has(x.id) && match(x)).sort(byLang);
    return [
      { key: 'installed', title: t('bible.installed'), data: installed.filter(match).sort(byLang) },
      { key: 'available', title: t('bible.available'), data: available },
    ];
  }, [catalog, installed, installedIds, query, lang, t]);

  const download = async (info: TranslationInfo) => {
    setBusy(info.id);
    try {
      await downloadTranslation(info);
      setInstalled(installedTranslations());
      setTranslation(info.id);
    } catch {
      setCatalogError(true);
    } finally {
      setBusy(null);
    }
  };

  const remove = (id: string) => {
    deleteTranslation(id);
    setInstalled(installedTranslations());
  };

  return (
    <View style={s.root}>
      <NightSky variant="graphite" />
      <ScreenHeader title={t('bible.translations')} />
      <View style={s.search}>
        <Ionicons name="search" size={16} color={theme_.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('bible.search')}
          placeholderTextColor={theme_.textMuted}
          style={s.input}
          autoCorrect={false}
        />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(x) => x.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
        renderSectionHeader={({ section }) => (
          <View>
            <Text style={s.section}>{section.title}</Text>
            {section.key === 'available' && catalog === null && !catalogError && (
              <ActivityIndicator color={theme_.accent} style={{ marginVertical: 12 }} />
            )}
            {section.key === 'available' && catalogError && <Text style={s.muted}>{t('bible.catalogError')}</Text>}
          </View>
        )}
        renderItem={({ item, section }) => {
          const active = item.id === translation;
          const isInstalled = section.key === 'installed';
          return (
            <Pressable
              style={[s.item, active && s.itemActive]}
              disabled={!isInstalled}
              onPress={() => setTranslation(item.id)}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{item.name}</Text>
                <Text style={s.muted}>
                  {item.language}
                  {item.bundled ? ` · ${t('bible.builtIn')}` : ''}
                  {item.license.startsWith('©') ? ` · ${item.license}` : ''}
                </Text>
              </View>
              {isInstalled ? (
                <>
                  {active && <Ionicons name="checkmark-circle" size={22} color={theme_.accent} />}
                  {!item.bundled && !active && (
                    <Pressable hitSlop={10} onPress={() => remove(item.id)}>
                      <Ionicons name="trash-outline" size={20} color={theme_.textMuted} />
                    </Pressable>
                  )}
                </>
              ) : busy === item.id ? (
                <ActivityIndicator color={theme_.accent} />
              ) : (
                <Pressable style={s.dl} disabled={busy !== null} onPress={() => download(item)}>
                  <Ionicons name="download-outline" size={16} color={theme_.onAccent} />
                  <Text style={s.dlText}>{t('bible.download')}</Text>
                </Pressable>
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  search: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 6,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    backgroundColor: t.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  input: { flex: 1, color: t.text, fontSize: 15 },
  section: { color: t.accent, fontSize: 13, fontWeight: '800' as const, letterSpacing: 1, marginTop: 16, marginBottom: 8 },
  item: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    padding: 14,
    marginBottom: 8,
    borderRadius: radius.card,
    backgroundColor: t.cardTranslucent,
    borderWidth: 1,
    borderColor: t.cardBorder,
  },
  itemActive: { borderColor: t.accent, backgroundColor: t.accentSoft },
  name: { color: t.text, fontSize: 15, fontWeight: '700' as const },
  muted: { color: t.textMuted, fontSize: 12, marginTop: 2 },
  dl: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: t.accent,
  },
  dlText: { color: t.onAccent, fontSize: 13, fontWeight: '800' as const },
});
