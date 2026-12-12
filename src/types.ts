import type { Lang } from './i18n/strings';
import type { SkyVariant } from './theme/colors';

export type CategoryId = 'god-bible' | 'sin' | 'meaning' | 'prayer';

export const CATEGORY_IDS: CategoryId[] = ['god-bible', 'sin', 'meaning', 'prayer'];
export const CATEGORY_FILTERS: (CategoryId | 'all')[] = ['all', ...CATEGORY_IDS];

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
  lang: Lang;
  title: string;
  category: CategoryId;
  readMinutes: number;
  summary: string;
  scripture: Scripture;
  sections: ArticleSection[];
  /** Фон-сцена экрана разбора, как в видео. */
  scene: SkyVariant;
  tiktokUrl?: string;
};
