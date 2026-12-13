import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { NightSky } from '../../components/NightSky';
import { ScreenHeader } from '../../components/ScreenHeader';
import { QuestionView } from '../../components/QuestionView';
import { Toast } from '../../components/Toast';
import { useAuth } from '../../context/Auth';
import { useAppData } from '../../context/AppData';
import { DEFAULT_TRANSLATION, useSettings, useThemedStyles } from '../../context/Settings';
import { listAllQuestions, saveQuestion } from '../../services/adminService';
import { loadBible } from '../../bible/store';
import { lookupVerses } from '../../bible/reference';
import { LANGS, type Lang } from '../../i18n/strings';
import { CATEGORY_IDS, type CategoryId, type Question } from '../../types';
import { radius, SKY_VARIANTS, type SkyVariant, type Theme } from '../../theme/colors';

type SectionDraft = { heading: string; text: string; verse: string; ref: string };

const emptySection = (): SectionDraft => ({ heading: '', text: '', verse: '', ref: '' });

export default function EditorScreen() {
  const params = useLocalSearchParams<{ id?: string; idea?: string; lang?: string }>();
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { isAdmin } = useAuth();
  const { refresh } = useAppData();

  const [id, setId] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>(params.lang === 'en' || params.lang === 'kk' ? params.lang : 'ru');
  const [category, setCategory] = useState<CategoryId>('god-bible');
  const [scene, setScene] = useState<SkyVariant>('warm');
  const [title, setTitle] = useState(typeof params.idea === 'string' ? params.idea : '');
  const [minutes, setMinutes] = useState('3');
  const [summary, setSummary] = useState('');
  const [verse, setVerse] = useState('');
  const [ref, setRef] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [sections, setSections] = useState<SectionDraft[]>([emptySection()]);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(typeof params.id === 'string');
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    if (typeof params.id !== 'string') return;
    listAllQuestions()
      .then((all) => {
        const q = all.find((x) => x.id === params.id);
        if (!q) return;
        setId(q.id);
        setLang(q.lang);
        setCategory(q.category);
        setScene(q.scene);
        setTitle(q.title);
        setMinutes(String(q.readMinutes));
        setSummary(q.summary);
        setVerse(q.scripture.text);
        setRef(q.scripture.reference);
        setTiktok(q.tiktokUrl ?? '');
        setSections(
          q.sections.map((x) => ({
            heading: x.heading,
            text: x.paragraphs.join('\n\n'),
            verse: x.scripture?.text ?? '',
            ref: x.scripture?.reference ?? '',
          })),
        );
      })
      .finally(() => setLoadingExisting(false));
  }, [params.id]);

  const build = (): Question => ({
    id: id ?? `q-${Crypto.randomUUID()}`,
    lang,
    title: title.trim(),
    category,
    readMinutes: Math.min(60, Math.max(1, parseInt(minutes, 10) || 2)),
    summary: summary.trim(),
    scripture: { text: verse.trim(), reference: ref.trim() },
    scene,
    tiktokUrl: tiktok.trim() || undefined,
    sections: sections
      .filter((x) => x.heading.trim() || x.text.trim())
      .map((x) => ({
        heading: x.heading.trim(),
        paragraphs: x.text
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean),
        ...(x.verse.trim() && x.ref.trim() ? { scripture: { text: x.verse.trim(), reference: x.ref.trim() } } : {}),
      })),
  });

  /** Подставляет текст стиха по ссылке из встроенного перевода языка разбора. */
  const fillFromBible = async (reference: string, apply: (text: string) => void) => {
    try {
      const bible = await loadBible(DEFAULT_TRANSLATION[lang]);
      const found = lookupVerses(bible, reference);
      if (found) apply(found);
      else setToast({ title: t('admin.fromBible'), message: t('admin.verseNotFound') });
    } catch {
      setToast({ title: t('admin.fromBible'), message: t('common.error') });
    }
  };

  const save = async () => {
    const q = build();
    if (!q.title || !q.summary || !q.scripture.text || !q.scripture.reference) {
      setToast({ title: t('common.error'), message: t('admin.required') });
      return;
    }
    setBusy(true);
    try {
      await saveQuestion(q);
      setId(q.id);
      await refresh();
      setToast({ title: t('admin.saved'), message: q.title });
      setTimeout(() => router.back(), 900);
    } catch (e) {
      setToast({ title: t('common.error'), message: e instanceof Error ? e.message : '' });
    } finally {
      setBusy(false);
    }
  };

  const updateSection = (i: number, patch: Partial<SectionDraft>) =>
    setSections((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  if (!isAdmin) {
    return (
      <View style={s.root}>
        <ScreenHeader />
      </View>
    );
  }

  const field = (label: string, value: string, onChange: (v: string) => void, opts?: { multiline?: boolean; keyboard?: 'numeric' | 'url' }) => (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        style={[s.input, opts?.multiline && s.multiline]}
        multiline={opts?.multiline}
        textAlignVertical={opts?.multiline ? 'top' : 'center'}
        keyboardType={opts?.keyboard === 'numeric' ? 'number-pad' : opts?.keyboard === 'url' ? 'url' : 'default'}
        autoCapitalize={opts?.keyboard === 'url' ? 'none' : 'sentences'}
        placeholderTextColor={theme_.textMuted}
      />
    </View>
  );

  const chips = <T extends string>(items: readonly T[], value: T, onChange: (v: T) => void, label: (v: T) => string) => (
    <View style={s.chips}>
      {items.map((it) => (
        <Pressable key={it} onPress={() => onChange(it)} style={[s.chip, value === it && s.chipOn]}>
          <Text style={[s.chipText, value === it && s.chipTextOn]}>{label(it)}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={s.root}>
      <NightSky variant={preview ? scene : 'graphite'} glowY={0.18} />
      <ScreenHeader
        title={preview ? t('admin.preview') : t('admin.edit')}
        right={
          <Pressable hitSlop={10} onPress={() => setPreview((p) => !p)}>
            <Ionicons name={preview ? 'create-outline' : 'eye-outline'} size={22} color={theme_.accent} />
          </Pressable>
        }
      />
      {loadingExisting ? (
        <ActivityIndicator color={theme_.accent} style={{ marginTop: 40 }} />
      ) : preview ? (
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 40 }}>
          <QuestionView q={build()} />
        </ScrollView>
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 100 }} keyboardShouldPersistTaps="handled">
            <Text style={s.label}>{t('admin.lang')}</Text>
            {chips(LANGS.map((l) => l.id), lang, setLang, (v) => LANGS.find((l) => l.id === v)?.label ?? v)}
            <Text style={s.label}>{t('admin.category')}</Text>
            {chips(CATEGORY_IDS, category, setCategory, (v) => t(`cat.${v}`))}
            <Text style={s.label}>{t('admin.scene')}</Text>
            {chips(SKY_VARIANTS, scene, setScene, (v) => t(`scene.${v}`))}

            {field(t('admin.fTitle'), title, setTitle, { multiline: true })}
            {field(t('admin.fMinutes'), minutes, setMinutes, { keyboard: 'numeric' })}
            {field(t('admin.fSummary'), summary, setSummary, { multiline: true })}

            <View style={s.verseBox}>
              {field(t('admin.fRef'), ref, setRef)}
              <Pressable style={s.bibleBtn} onPress={() => fillFromBible(ref, setVerse)}>
                <Ionicons name="book-outline" size={16} color={theme_.accent} />
                <Text style={s.bibleBtnText}>{t('admin.fromBible')}</Text>
              </Pressable>
              {field(t('admin.fVerse'), verse, setVerse, { multiline: true })}
            </View>

            {field(t('admin.fTiktok'), tiktok, setTiktok, { keyboard: 'url' })}

            <Text style={s.section}>{t('admin.sections')}</Text>
            {sections.map((sec, i) => (
              <View key={i} style={s.sectionCard}>
                <View style={s.sectionHead}>
                  <Text style={s.sectionNum}>{String(i + 1).padStart(2, '0')}</Text>
                  {sections.length > 1 && (
                    <Pressable hitSlop={10} onPress={() => setSections((p) => p.filter((_, j) => j !== i))}>
                      <Ionicons name="close-circle-outline" size={20} color={theme_.textMuted} />
                    </Pressable>
                  )}
                </View>
                {field(t('admin.sHeading'), sec.heading, (v) => updateSection(i, { heading: v }))}
                {field(t('admin.sText'), sec.text, (v) => updateSection(i, { text: v }), { multiline: true })}
                {field(t('admin.sRef'), sec.ref, (v) => updateSection(i, { ref: v }))}
                <Pressable style={s.bibleBtn} onPress={() => fillFromBible(sec.ref, (v) => updateSection(i, { verse: v }))}>
                  <Ionicons name="book-outline" size={16} color={theme_.accent} />
                  <Text style={s.bibleBtnText}>{t('admin.fromBible')}</Text>
                </Pressable>
                {field(t('admin.sVerse'), sec.verse, (v) => updateSection(i, { verse: v }), { multiline: true })}
              </View>
            ))}
            <Pressable style={s.addBtn} onPress={() => setSections((p) => [...p, emptySection()])}>
              <Ionicons name="add" size={18} color={theme_.accent} />
              <Text style={s.bibleBtnText}>{t('admin.addSection')}</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <View style={[s.bar, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable style={[s.primary, busy && { opacity: 0.6 }]} onPress={save} disabled={busy}>
          {busy ? <ActivityIndicator color={theme_.onAccent} /> : <Text style={s.primaryText}>{t('common.save')}</Text>}
        </Pressable>
      </View>
      <Toast visible={toast !== null} title={toast?.title ?? ''} message={toast?.message ?? ''} onHide={() => setToast(null)} />
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  label: { color: t.textSecondary, fontSize: 13, fontWeight: '700' as const, marginBottom: 6 },
  input: {
    minHeight: 46,
    color: t.text,
    fontSize: 15,
    backgroundColor: t.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  multiline: { minHeight: 96 },
  chips: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: t.cardBorder, backgroundColor: t.card },
  chipOn: { borderColor: t.accent, backgroundColor: t.accentSoft },
  chipText: { color: t.textSecondary, fontSize: 13, fontWeight: '600' as const },
  chipTextOn: { color: t.accent },
  verseBox: { borderWidth: 1, borderColor: t.accentBorder, backgroundColor: t.accentSoft, borderRadius: radius.card, padding: 12, marginBottom: 12 },
  bibleBtn: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, alignSelf: 'flex-start' as const, marginBottom: 10 },
  bibleBtnText: { color: t.accent, fontSize: 13, fontWeight: '700' as const },
  section: { color: t.accent, fontSize: 13, fontWeight: '800' as const, letterSpacing: 1, marginTop: 10, marginBottom: 10 },
  sectionCard: { backgroundColor: t.cardTranslucent, borderRadius: radius.card, borderWidth: 1, borderColor: t.cardBorder, padding: 12, marginBottom: 12 },
  sectionHead: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, marginBottom: 8 },
  sectionNum: { color: t.accent, fontSize: 14, fontWeight: '800' as const },
  addBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: 'dashed' as const,
    borderColor: t.accentBorder,
  },
  bar: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: t.tabBar,
    borderTopWidth: 1,
    borderTopColor: t.tabBorder,
  },
  primary: { height: 48, borderRadius: radius.pill, backgroundColor: t.accent, alignItems: 'center' as const, justifyContent: 'center' as const },
  primaryText: { color: t.onAccent, fontSize: 15, fontWeight: '800' as const },
});
