/** [номер стиха, текст] */
export type Verse = [number, string];

export type BibleBook = {
  /** Номер книги по нумерации getBible: 1–39 Ветхий Завет, 40–66 Новый, 67+ неканонические. */
  nr: number;
  name: string;
  chapters: Verse[][];
};

export type BibleData = {
  id: string;
  name: string;
  lang: string;
  license: string;
  books: BibleBook[];
};

export type TranslationInfo = {
  id: string;
  name: string;
  lang: string;
  language: string;
  license: string;
  bundled: boolean;
};

export type Testament = 'ot' | 'nt' | 'deutero';

export function testamentOf(nr: number): Testament {
  if (nr >= 1 && nr <= 39) return 'ot';
  if (nr >= 40 && nr <= 66) return 'nt';
  return 'deutero';
}
