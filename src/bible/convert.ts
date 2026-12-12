import type { BibleData, BibleBook, Verse } from './types';

/** Формат api.getbible.net/v2/<id>.json — только нужные поля. */
type GetBibleJson = {
  translation: string;
  abbreviation: string;
  lang: string;
  distribution_license?: string;
  books: {
    nr: number;
    name: string;
    chapters: { chapter: number; verses: { verse: number; text: string }[] }[];
  }[];
};

const clean = (s: string) => s.replace(/¶/g, '').replace(/\s+/g, ' ').trim();

/** То же преобразование, что scripts/build_bible.py, но на устройстве — для скачиваемых переводов. */
export function convertGetBible(raw: unknown): BibleData {
  const src = raw as GetBibleJson;
  if (!src || !Array.isArray(src.books) || src.books.length === 0) throw new Error('bad translation file');
  const books: BibleBook[] = src.books.map((b) => {
    const chapters = [...b.chapters].sort((a, c) => a.chapter - c.chapter);
    chapters.forEach((ch, i) => {
      if (ch.chapter !== i + 1) throw new Error(`chapter gap in ${b.name}`);
    });
    return {
      nr: b.nr,
      name: String(b.name).trim(),
      chapters: chapters.map((ch) =>
        [...ch.verses]
          .sort((a, c) => a.verse - c.verse)
          .map((v): Verse => [v.verse, clean(String(v.text))])
          .filter((v) => v[1].length > 0),
      ),
    };
  });
  return {
    id: src.abbreviation,
    name: src.translation,
    lang: src.lang,
    license: src.distribution_license ?? '',
    books,
  };
}

/** bolls.life: /static/translations/<ID>.json — плоский список стихов; названия книг — из /get-books/<ID>/. */
type BollsVerse = { book: number; chapter: number; verse: number; text: string };
type BollsBook = { bookid: number; name: string; chapters: number };

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&lt;': '<', '&gt;': '>', '&#39;': "'" };

/** Убирает разметку bolls: сноски (<sup>, <n>, <S>), заголовки «chapter N», переносы и прочие теги. */
export function cleanBollsText(s: string): string {
  return s
    .replace(/<(sup|n|S)>[\s\S]*?<\/\1>/g, '')
    .replace(/<b>\s*chapter\s+\d+\s*<\/b>/gi, '')
    .replace(/<br\s*\/?>|<pb\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&[#a-z0-9]+;/gi, (e) => ENTITIES[e.toLowerCase()] ?? ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function convertBolls(rawVerses: unknown, rawBooks: unknown, meta: { id: string; name: string; license: string }): BibleData {
  if (!Array.isArray(rawVerses) || !Array.isArray(rawBooks)) throw new Error('bad translation file');
  const names = new Map<number, string>();
  for (const b of rawBooks as BollsBook[]) {
    if (Number.isInteger(b?.bookid) && typeof b.name === 'string') names.set(b.bookid, b.name.replace(/\.{3}$/, '').trim());
  }
  const byBook = new Map<number, Map<number, Verse[]>>();
  for (const v of rawVerses as BollsVerse[]) {
    if (!v || !Number.isInteger(v.book) || !Number.isInteger(v.chapter) || !Number.isInteger(v.verse)) continue;
    if (v.book < 1 || v.book > 88 || v.chapter < 1 || v.chapter > 200 || v.verse < 1 || v.verse > 200) continue;
    const text = cleanBollsText(String(v.text ?? ''));
    if (!text) continue;
    let chapters = byBook.get(v.book);
    if (!chapters) byBook.set(v.book, (chapters = new Map()));
    let list = chapters.get(v.chapter);
    if (!list) chapters.set(v.chapter, (list = []));
    list.push([v.verse, text]);
  }
  const books: BibleBook[] = [...byBook.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([nr, chapters]) => {
      const last = Math.max(...chapters.keys());
      // Неполные переводы: пропущенная глава остаётся пустой, чтобы номера глав совпадали с индексами.
      const list = Array.from({ length: last }, (_, i) => (chapters.get(i + 1) ?? []).sort((a, b) => a[0] - b[0]));
      return { nr, name: names.get(nr) ?? String(nr), chapters: list };
    });
  if (books.length === 0) throw new Error('empty translation');
  return { id: meta.id, name: meta.name, lang: 'ru', license: meta.license, books };
}

export function isBibleData(x: unknown): x is BibleData {
  const d = x as BibleData;
  return !!d && typeof d.id === 'string' && Array.isArray(d.books) && d.books.length > 0 && Array.isArray(d.books[0].chapters);
}
