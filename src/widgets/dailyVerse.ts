import type { BibleData } from '../bible/types';
import { dateKey } from '../services/streak';

/**
 * Стихи дня: [номер книги getBible, глава, первый стих, последний стих].
 * Псалмы не берём: в синодальном переводе у них другая нумерация, чем в KJV.
 */
const DAILY: [number, number, number, number][] = [
  [43, 3, 16, 16], [45, 8, 28, 28], [50, 4, 13, 13], [24, 29, 11, 11], [23, 41, 10, 10],
  [20, 3, 5, 6], [6, 1, 9, 9], [40, 11, 28, 28], [46, 13, 4, 4], [45, 12, 2, 2],
  [48, 5, 22, 23], [49, 2, 8, 8], [58, 11, 1, 1], [59, 1, 5, 5], [60, 5, 7, 7],
  [62, 4, 19, 19], [43, 14, 6, 6], [43, 16, 33, 33], [40, 6, 33, 33], [40, 5, 9, 9],
  [23, 40, 31, 31], [25, 3, 22, 23], [33, 6, 8, 8], [45, 5, 8, 8], [45, 15, 13, 13],
  [47, 5, 17, 17], [47, 12, 9, 9], [50, 4, 6, 6], [51, 3, 23, 23], [55, 1, 7, 7],
  [58, 13, 5, 5], [62, 1, 9, 9], [5, 31, 6, 6], [4, 6, 24, 26], [40, 7, 7, 7],
  [42, 1, 37, 37], [43, 8, 12, 12], [43, 15, 13, 13], [45, 10, 9, 9], [52, 5, 16, 18],
  [66, 21, 4, 4], [23, 26, 3, 3], [20, 16, 3, 3], [36, 3, 17, 17], [41, 9, 23, 23],
  [49, 4, 32, 32], [48, 6, 9, 9], [46, 10, 13, 13], [43, 11, 25, 25], [40, 28, 20, 20],
];

export type DailyVerse = { d: string; t: string; r: string };

function dayIndex(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

function resolve(data: BibleData, idx: number): { t: string; r: string } | null {
  // Если стих не нашёлся в переводе (другая нумерация), берём следующий по списку.
  for (let k = 0; k < DAILY.length; k++) {
    const [nr, ch, from, to] = DAILY[(idx + k) % DAILY.length];
    const book = data.books.find((b) => b.nr === nr);
    const verses = book?.chapters[ch - 1]?.filter(([n]) => n >= from && n <= to);
    if (book && verses && verses.length) {
      const text = verses.map(([, t]) => t.trim()).join(' ').slice(0, 400);
      return { t: text, r: `${book.name} ${ch}:${from}${to > from ? `–${to}` : ''}` };
    }
  }
  return null;
}

/** Стихи на `days` дней вперёд начиная с `from`: виджет сам выберет сегодняшний, даже если приложение не открывали. */
export function buildVerseSchedule(data: BibleData, from: Date, days = 21): DailyVerse[] {
  const out: DailyVerse[] = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    const v = resolve(data, dayIndex(day));
    if (v) out.push({ d: dateKey(day), ...v });
  }
  return out;
}

export function verseFor(schedule: DailyVerse[], now: Date): DailyVerse | null {
  const k = dateKey(now);
  return schedule.find((v) => v.d === k) ?? null;
}
