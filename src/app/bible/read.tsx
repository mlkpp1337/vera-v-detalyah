import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Share, View } from 'react-native';
import { Text } from '../../components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useSettings, useThemedStyles } from '../../context/Settings';
import { useBible } from '../../bible/useBible';
import { getBookContext } from '../../bible/context';
import { BibleContextSheet } from '../../components/BibleContextSheet';
import { radius, type Theme } from '../../theme/colors';
import { AudioPlayerBar } from '../../components/AudioPlayerBar';
import { useChapterPlayer } from '../../audio/useChapterPlayer';
import { audioAvailable } from '../../audio/bibleBrain';
import { audioKindFor } from '../../audio/bibleBrainCore';

export default function ReadScreen() {
  const params = useLocalSearchParams<{ book: string; chapter: string }>();
  const insets = useSafeAreaInsets();
  const { t, theme_, setLastRead, translation, lang } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { data } = useBible();
  const listRef = useRef<FlatList>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [ctxOpen, setCtxOpen] = useState(false);

  const bookIndex = data ? data.books.findIndex((b) => b.nr === Number(params.book)) : -1;
  // Если в выбранном переводе нет этой книги (например, неканонической) — открываем первую.
  const book = data ? data.books[bookIndex >= 0 ? bookIndex : 0] : undefined;
  const chapterNr = book ? Math.min(Math.max(1, Number(params.chapter) || 1), book.chapters.length) : 1;
  const verses = useMemo(() => book?.chapters[chapterNr - 1] ?? [], [book, chapterNr]);
  const hasContext = !!book && !!getBookContext(lang, book.nr);
  const audioKind = data && audioAvailable() ? audioKindFor(translation, data.name, data.lang) : null;

  useEffect(() => {
    setSelected([]);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
    if (book) setLastRead({ translation, book: book.nr, chapter: chapterNr });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.nr, chapterNr, translation]);

  const go = (delta: number) => {
    if (!data || !book) return;
    const bi = data.books.indexOf(book);
    let nb = bi;
    let nc = chapterNr + delta;
    if (nc < 1) {
      if (bi === 0) return;
      nb = bi - 1;
      nc = data.books[nb].chapters.length;
    } else if (nc > book.chapters.length) {
      if (bi === data.books.length - 1) return;
      nb = bi + 1;
      nc = 1;
    }
    router.setParams({ book: String(data.books[nb].nr), chapter: String(nc) });
  };

  const player = useChapterPlayer({
    kind: audioKind,
    bookNr: book && book.nr <= 66 ? book.nr : null,
    chapter: chapterNr,
    verses,
    title: book ? `${book.name} ${chapterNr}` : '',
    subtitle: data?.name ?? '',
    onChapterEnd: () => goRef.current(1),
  });
  const goRef = useRef(go);
  goRef.current = (delta: number) => {
    if (delta > 0 && atEndRef.current) player.close();
    else go(delta);
  };
  const atEndRef = useRef(false);

  // Звучащий стих держим на экране.
  useEffect(() => {
    if (!player.currentVerse) return;
    const index = verses.findIndex(([n]) => n === player.currentVerse);
    if (index >= 0) listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.3 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.currentVerse]);

  // Начало и конец Библии (в этом переводе): там нет кнопок «назад» и «дальше».
  const bookPos = data && book ? data.books.indexOf(book) : -1;
  const atStart = bookPos === 0 && chapterNr === 1;
  const atEnd = !!data && !!book && bookPos === data.books.length - 1 && chapterNr === book.chapters.length;
  atEndRef.current = atEnd || (!!book && book.nr >= 66 && chapterNr === book.chapters.length);

  const toggle = (n: number) => setSelected((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n].sort((a, b) => a - b)));

  const selection = () => {
    if (!book || !data || selected.length === 0) return null;
    const text = verses.filter(([n]) => selected.includes(n)).map(([, v]) => v).join(' ');
    const first = selected[0];
    const last = selected[selected.length - 1];
    const range = first === last ? `${first}` : selected.length === last - first + 1 ? `${first}–${last}` : selected.join(', ');
    return { text, ref: `${book.name} ${chapterNr}:${range} (${data.name})` };
  };

  const shareSelected = () => {
    const sel = selection();
    if (sel) Share.share({ message: `«${sel.text}»\n— ${sel.ref}\n\n${t('app.name')}` }).catch(() => undefined);
  };

  const sendToFriend = () => {
    const sel = selection();
    if (sel) router.push({ pathname: '/share-friend', params: { body: sel.text, ref: sel.ref } });
  };

  return (
    <View style={s.root}>
      <NightSky variant="graphite" glowY={0.05} />
      <ScreenHeader
        title={book ? `${book.name} ${chapterNr}` : ''}
        right={
          <View style={s.headRight}>
            {audioKind && book && book.nr <= 66 ? (
              <Pressable hitSlop={10} onPress={() => (player.open ? player.close() : player.start())} accessibilityLabel={t('audio.listen')}>
                <Ionicons name={player.open ? 'headset' : 'headset-outline'} size={22} color={theme_.accent} />
              </Pressable>
            ) : null}
            <Pressable hitSlop={10} onPress={() => router.push('/bible/translations')}>
              <Ionicons name="language-outline" size={22} color={theme_.accent} />
            </Pressable>
          </View>
        }
      />
      {!book ? (
        <ActivityIndicator color={theme_.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          ref={listRef}
          data={verses}
          keyExtractor={([n]) => String(n)}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: player.open ? 200 : 120 }}
          onScrollToIndexFailed={({ index, averageItemLength }) =>
            listRef.current?.scrollToOffset({ offset: Math.max(0, index * averageItemLength - 120), animated: true })
          }
          ListHeaderComponent={
            <View style={s.head}>
              <Text style={s.chapterLabel}>{t('bible.chapter').toUpperCase()}</Text>
              <Text style={s.chapterNum}>{chapterNr}</Text>
              {hasContext ? (
                <Pressable style={s.ctxChip} onPress={() => setCtxOpen(true)} hitSlop={6}>
                  <Ionicons name="information-circle-outline" size={16} color={theme_.accent} />
                  <Text style={s.ctxChipText} numberOfLines={1}>
                    {t('bible.context')}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          }
          renderItem={({ item: [n, text] }) => {
            const on = selected.includes(n);
            const reading = player.currentVerse === n;
            return (
              // Пока открыт плеер, нажатие на стих включает чтение с него; выделить стих можно долгим нажатием.
              <Pressable
                onPress={() => (player.open && selected.length === 0 ? player.start(n) : toggle(n))}
                onLongPress={() => toggle(n)}
                style={[s.verse, reading && s.verseReading, on && s.verseOn]}
              >
                <Text style={s.verseText}>
                  <Text style={s.verseNum}>{n} </Text>
                  {text}
                </Text>
              </Pressable>
            );
          }}
        />
      )}

      {book ? (
        <BibleContextSheet
          visible={ctxOpen}
          onClose={() => setCtxOpen(false)}
          bookNr={book.nr}
          bookName={book.name}
          chapter={chapterNr}
        />
      ) : null}

      <View style={[s.bar, { paddingBottom: insets.bottom + 10 }]}>
        {player.open && book ? (
          <View style={s.playerWrap}>
            <AudioPlayerBar
              title={`${book.name} ${chapterNr}`}
              playing={player.playing}
              loading={player.loading}
              error={player.error}
              rate={player.rate}
              approx={player.approx}
              onToggle={player.toggle}
              onPrev={player.prevVerse}
              onNext={player.nextVerse}
              onRate={player.cycleRate}
              onClose={player.close}
            />
          </View>
        ) : null}
        {selected.length > 0 ? (
          <>
            <Pressable style={[s.navBtn, s.shareBtn, { flex: 1.6 }]} onPress={shareSelected}>
              <Ionicons name="share-outline" size={18} color={theme_.onAccent} />
              <Text style={[s.navText, { color: theme_.onAccent }]} numberOfLines={1}>
                {t('bible.shareVerse')} ({selected.length})
              </Text>
            </Pressable>
            <Pressable style={s.navBtn} onPress={sendToFriend}>
              <Ionicons name="people-outline" size={18} color={theme_.text} />
              <Text style={s.navText} numberOfLines={1}>
                {t('bible.toFriend')}
              </Text>
            </Pressable>
            {hasContext ? (
              <Pressable style={s.iconBtn} onPress={() => setCtxOpen(true)} accessibilityLabel={t('bible.context')}>
                <Ionicons name="information-circle-outline" size={22} color={theme_.accent} />
              </Pressable>
            ) : null}
          </>
        ) : (
          <>
            {atStart ? (
              <View style={{ flex: 1 }} />
            ) : (
              <Pressable style={s.navBtn} onPress={() => go(-1)}>
                <Ionicons name="chevron-back" size={18} color={theme_.text} />
                <Text style={s.navText} numberOfLines={1}>{t('bible.prev')}</Text>
              </Pressable>
            )}
            {atEnd ? (
              <View style={{ flex: 1 }} />
            ) : (
              <Pressable style={s.navBtn} onPress={() => go(1)}>
                <Text style={s.navText} numberOfLines={1}>{t('bible.next')}</Text>
                <Ionicons name="chevron-forward" size={18} color={theme_.text} />
              </Pressable>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  head: { alignItems: 'center' as const, marginVertical: 14 },
  chapterLabel: { color: t.accent, fontSize: 12, fontWeight: '800' as const, letterSpacing: 2 },
  chapterNum: { color: t.text, fontSize: 40, fontWeight: '900' as const },
  verse: { paddingVertical: 4, paddingHorizontal: 6, borderRadius: 8, marginHorizontal: -6 },
  verseReading: { backgroundColor: t.accentSoft, borderLeftWidth: 3, borderLeftColor: t.accent },
  playerWrap: { position: 'absolute' as const, left: 0, right: 0, bottom: '100%' as const },
  headRight: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 16 },
  verseOn: { backgroundColor: t.accentSoft, borderWidth: 1, borderColor: t.accentBorder },
  verseText: { color: t.text, fontSize: 18, lineHeight: 29 },
  verseNum: { color: t.accent, fontSize: 12, fontWeight: '800' as const },
  bar: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row' as const,
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: t.tabBar,
    borderTopWidth: 1,
    borderTopColor: t.tabBorder,
  },
  navBtn: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.cardBorder,
    backgroundColor: t.card,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
  },
  shareBtn: { backgroundColor: t.accent, borderColor: t.accent },
  iconBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  ctxChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.accentSoft,
  },
  ctxChipText: { color: t.accent, fontSize: 13, fontWeight: '700' as const },
  navText: { color: t.text, fontSize: 14, fontWeight: '700' as const },
});
