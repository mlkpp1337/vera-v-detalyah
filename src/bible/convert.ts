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

export function isBibleData(x: unknown): x is BibleData {
  const d = x as BibleData;
  return !!d && typeof d.id === 'string' && Array.isArray(d.books) && d.books.length > 0 && Array.isArray(d.books[0].chapters);
}
