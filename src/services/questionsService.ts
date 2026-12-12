import AsyncStorage from '@react-native-async-storage/async-storage';
import { LOCAL_QUESTIONS } from '../data/questions';
import { LOCAL_QUESTIONS_EN } from '../data/questions.en';
import type { Lang } from '../i18n/strings';
import { SKY_VARIANTS, type SkyVariant } from '../theme/colors';
import { CATEGORY_IDS, type ArticleSection, type CategoryId, type Question } from '../types';
import { supabase } from './supabase';

const cacheKey = (lang: Lang) => `questions_cache_v2_${lang}`;

export type QuestionRow = {
  id: string;
  lang: string;
  title: string;
  category: string;
  read_minutes: number;
  summary: string;
  scripture_text: string;
  scripture_reference: string;
  sections: unknown;
  scene: string | null;
  tiktok_url: string | null;
};

const LOCAL: Partial<Record<Lang, Question[]>> = { ru: LOCAL_QUESTIONS, en: LOCAL_QUESTIONS_EN };

function isSection(s: unknown): s is ArticleSection {
  if (!s || typeof s !== 'object') return false;
  const v = s as ArticleSection;
  return typeof v.heading === 'string' && Array.isArray(v.paragraphs) && v.paragraphs.every((p) => typeof p === 'string');
}

export function isQuestion(q: unknown): q is Question {
  if (!q || typeof q !== 'object') return false;
  const v = q as Question;
  return (
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    CATEGORY_IDS.includes(v.category) &&
    typeof v.summary === 'string' &&
    typeof v.scripture?.text === 'string' &&
    typeof v.scripture?.reference === 'string' &&
    Array.isArray(v.sections) &&
    v.sections.every(isSection)
  );
}

export function fromRow(row: QuestionRow): Question | null {
  const lang: Lang = row.lang === 'en' || row.lang === 'kk' ? row.lang : 'ru';
  const scene: SkyVariant = SKY_VARIANTS.includes(row.scene as SkyVariant) ? (row.scene as SkyVariant) : 'warm';
  const q = {
    id: row.id,
    lang,
    title: row.title,
    category: row.category as CategoryId,
    readMinutes: Number(row.read_minutes) || 2,
    summary: row.summary,
    scripture: { text: row.scripture_text, reference: row.scripture_reference },
    sections: Array.isArray(row.sections) ? row.sections : [],
    scene,
    tiktokUrl: row.tiktok_url || undefined,
  };
  return isQuestion(q) ? q : null;
}

export function toRow(q: Question): QuestionRow {
  return {
    id: q.id,
    lang: q.lang,
    title: q.title,
    category: q.category,
    read_minutes: q.readMinutes,
    summary: q.summary,
    scripture_text: q.scripture.text,
    scripture_reference: q.scripture.reference,
    sections: q.sections,
    scene: q.scene,
    tiktok_url: q.tiktokUrl ?? null,
  };
}

async function readCache(lang: Lang): Promise<Question[] | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(lang));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isQuestion) : null;
  } catch {
    return null;
  }
}

export type QuestionsResult = { questions: Question[]; fallback: boolean };

/**
 * Разборы на языке приложения: облачные (Supabase) + встроенные; без сети — кэш.
 * Если на языке ничего нет — русские, с флагом fallback.
 */
export async function fetchQuestions(lang: Lang): Promise<QuestionsResult> {
  const local = LOCAL[lang] ?? [];
  let cloud: Question[] | null = null;
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('lang', lang)
        .order('created_at', { ascending: false });
      if (error) throw error;
      cloud = (data as QuestionRow[]).map(fromRow).filter((q): q is Question => q !== null);
      await AsyncStorage.setItem(cacheKey(lang), JSON.stringify(cloud));
    } catch (e) {
      console.warn('[questionsService] Supabase недоступен, используется кэш:', e);
      cloud = await readCache(lang);
    }
  }
  const ids = new Set((cloud ?? []).map((q) => q.id));
  const merged = [...(cloud ?? []), ...local.filter((q) => !ids.has(q.id))];
  if (merged.length > 0) return { questions: merged, fallback: false };
  return { questions: LOCAL_QUESTIONS, fallback: true };
}

/** Поиск разбора по id на любом языке (для закладок, сделанных на другом языке). */
export function findLocalQuestion(id: string): Question | undefined {
  return [...LOCAL_QUESTIONS, ...LOCAL_QUESTIONS_EN].find((q) => q.id === id);
}

const normalize = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

/** Живой поиск: заголовок, суть, текст разбора и библейские цитаты со ссылками. */
export function filterQuestions(list: Question[], query: string, category: CategoryId | 'all'): Question[] {
  const q = normalize(query.trim());
  return list.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    const haystack = [
      item.title,
      item.summary,
      item.scripture.text,
      item.scripture.reference,
      ...item.sections.flatMap((s) => [s.heading, ...s.paragraphs, s.scripture?.text ?? '', s.scripture?.reference ?? '']),
    ]
      .map(normalize)
      .join('\n');
    return haystack.includes(q);
  });
}
