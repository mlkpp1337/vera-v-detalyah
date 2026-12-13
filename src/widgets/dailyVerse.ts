import type { BibleData } from '../bible/types';
import { dateKey } from '../services/streak';

export type DailyVerse = { d: string; t: string; r: string };

/**
 * Книги, из которых берётся стих дня (нумерация getBible): Псалтирь, Притчи, Екклесиаст, Исаия, Иеремия
 * и весь Новый Завет. Остальное Писание чаще даёт стихи, непонятные без контекста (родословия, законы, описи).
 */
const POOL = [19, 20, 21, 23, 24, ...Array.from({ length: 27 }, (_, i) => 40 + i)];

const MIN_LEN = 50;
// Не длиннее 200 знаков: стих должен целиком помещаться в виджет 4×2 на Android.
const MAX_LEN = 200;
const TRIES = 40;

/** FNV-1a: из строки «пользователь + дата» получаем число, одинаковое при каждом запуске. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: детерминированный генератор, чтобы стих дня не менялся при повторном открытии приложения. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Законченная мысль: начинается с заглавной буквы и кончается точкой, «!» или «?». */
export function isStandalone(text: string): boolean {
  const t = text.trim();
  if (t.length < MIN_LEN || t.length > MAX_LEN) return false;
  const first = t.replace(/^[«"„(\[]+/, '').charAt(0);
  if (!first || first === first.toLowerCase()) return false;
  // Начало с союза — обычно продолжение предыдущего стиха, без него непонятно.
  if (/^[«"„(\[]*(А|И|Но|Ибо|Тогда|Так|Потому|And|But|For|Then|So|Therefore|Wherefore|Whereof|Who|Which)[\s,]/.test(t)) return false;
  return /[.!?][»"”)]*$/.test(t);
}

/** Случайный стих для этого пользователя на этот день; у каждого человека своя последовательность. */
export function pickVerse(data: BibleData, seed: string, day: string): { t: string; r: string } | null {
  const books = data.books.filter((b) => POOL.includes(b.nr) && b.chapters.length > 0);
  if (!books.length) return null;
  const rand = rng(hash(`${seed}|${day}`));
  for (let k = 0; k < TRIES; k++) {
    const book = books[Math.floor(rand() * books.length)];
    const ci = Math.floor(rand() * book.chapters.length);
    const candidates = (book.chapters[ci] ?? []).filter(([, t]) => isStandalone(t));
    if (!candidates.length) continue;
    const [n, t] = candidates[Math.floor(rand() * candidates.length)];
    return { t: t.trim(), r: `${book.name} ${ci + 1}:${n}` };
  }
  return null;
}

/** Стихи на `days` дней вперёд начиная с `from`: виджет сам выберет сегодняшний, даже если приложение не открывали. */
export function buildVerseSchedule(data: BibleData, from: Date, seed: string, days = 21): DailyVerse[] {
  const out: DailyVerse[] = [];
  for (let i = 0; i < days; i++) {
    const key = dateKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i));
    const v = pickVerse(data, seed, key);
    if (v) out.push({ d: key, ...v });
  }
  return out;
}

export function verseFor(schedule: DailyVerse[], now: Date): DailyVerse | null {
  const k = dateKey(now);
  return schedule.find((v) => v.d === k) ?? null;
}
