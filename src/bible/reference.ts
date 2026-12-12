import type { BibleData } from './types';

export type ParsedRef = { book: string; chapter: number; verseFrom: number; verseTo: number };

/** «Иоанна 3:16», «1 Kings 19:4–5», «Римлянам 3:25-26». */
export function parseReference(input: string): ParsedRef | null {
  const m = input.trim().match(/^(.+?)\s+(\d+):(\d+)(?:\s*[-–—]\s*(\d+))?$/);
  if (!m) return null;
  const chapter = Number(m[2]);
  const verseFrom = Number(m[3]);
  const verseTo = m[4] ? Number(m[4]) : verseFrom;
  if (chapter < 1 || verseFrom < 1 || verseTo < verseFrom || verseTo - verseFrom > 50) return null;
  return { book: m[1].trim(), chapter, verseFrom, verseTo };
}

// «3-я Царств» и «3 Царств», «1-е Петру» и «1 Петра» должны совпадать по номеру книги.
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/^(\d)(?:ая|ое|я|е|й)/u, '$1');

/** Сопоставление по началу названия: «Иоанна» → «Иоанн», «Римлянам» → «Римлянам», «1 Kings» → «1 Kings». */
export function findBook(data: BibleData, name: string) {
  const q = norm(name);
  if (!q) return undefined;
  const exact = data.books.find((b) => norm(b.name) === q);
  if (exact) return exact;
  let best: { book: (typeof data.books)[number]; score: number } | undefined;
  for (const b of data.books) {
    const n = norm(b.name);
    let i = 0;
    while (i < n.length && i < q.length && n[i] === q[i]) i++;
    // Цифра в начале («1-е», «2») должна совпадать, иначе 1 и 2 Петра перепутаются.
    if (/\d/.test(q[0]) !== /\d/.test(n[0]) || (/\d/.test(q[0]) && q[0] !== n[0])) continue;
    if (i >= Math.min(3, n.length, q.length) && (!best || i > best.score)) best = { book: b, score: i };
  }
  return best?.book;
}

export function lookupVerses(data: BibleData, ref: string): string | null {
  const p = parseReference(ref);
  if (!p) return null;
  const book = findBook(data, p.book);
  const chapter = book?.chapters[p.chapter - 1];
  if (!chapter) return null;
  const verses = chapter.filter(([n]) => n >= p.verseFrom && n <= p.verseTo).map(([, t]) => t);
  return verses.length ? verses.join(' ') : null;
}
