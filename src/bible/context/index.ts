import type { Lang } from '../../i18n/strings';
import { CONTEXT_EN } from './en';
import { CONTEXT_RU } from './ru';
import type { BookContext } from './types';

export type { BookContext } from './types';

/** Справка к книге (1–66). Казахской версии нет — показываем русскую. Для неканонических книг — null. */
export function getBookContext(lang: Lang, nr: number): BookContext | null {
  return (lang === 'en' ? CONTEXT_EN : CONTEXT_RU)[nr] ?? null;
}

/** Отрывок книги, в который входит глава; если нумерация перевода другая — ближайший по номеру. */
export function partFor(ctx: BookContext, chapter: number): { from: number; to: number; text: string } | null {
  if (ctx.parts.length === 0) return null;
  const hit = ctx.parts.find(([a, b]) => chapter >= a && chapter <= b) ?? (chapter < ctx.parts[0][0] ? ctx.parts[0] : ctx.parts[ctx.parts.length - 1]);
  return { from: hit[0], to: hit[1], text: hit[2] };
}
