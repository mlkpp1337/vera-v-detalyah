export type CategoryId = 'god-bible' | 'sin' | 'meaning' | 'prayer';

export const CATEGORIES: { id: CategoryId | 'all'; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'god-bible', label: 'О Боге и Библии' },
  { id: 'sin', label: 'Грех и борьба' },
  { id: 'meaning', label: 'Смысл и испытания' },
  { id: 'prayer', label: 'Молитва' },
];

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? '';
}

export type Scripture = {
  text: string;
  reference: string;
};

export type ArticleSection = {
  heading: string;
  paragraphs: string[];
  scripture?: Scripture;
};

export type Question = {
  id: string;
  title: string;
  category: CategoryId;
  readMinutes: number;
  summary: string;
  scripture: Scripture;
  sections: ArticleSection[];
  tiktokUrl?: string;
};
