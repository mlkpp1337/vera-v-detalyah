import type { Lang } from './strings';

/** «1 день, 2 дня, 5 дней, 21 день, 111 дней» — слово «день» в нужной форме для числа n. */
export function dayWord(lang: Lang, n: number): string {
  const a = Math.abs(Math.trunc(n));
  if (lang === 'en') return a === 1 ? 'day' : 'days';
  if (lang === 'kk') return 'күн';
  const d10 = a % 10;
  const d100 = a % 100;
  if (d10 === 1 && d100 !== 11) return 'день';
  if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return 'дня';
  return 'дней';
}

/** «5 дней» / «5 days» / «5 күн». */
export function daysCount(lang: Lang, n: number): string {
  return `${n} ${dayWord(lang, n)}`;
}
