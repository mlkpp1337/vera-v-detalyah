import AsyncStorage from '@react-native-async-storage/async-storage';
import { LOCAL_QUESTIONS } from '../data/questions';
import { CATEGORIES, type CategoryId, type Question } from '../types';
import { supabase } from './supabase';

const CACHE_KEY = 'questions_cache_v1';

type QuestionRow = {
  id: string;
  title: string;
  category: string;
  read_minutes: number;
  summary: string;
  scripture_text: string;
  scripture_reference: string;
  sections: unknown;
  tiktok_url: string | null;
};

const CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id).filter((id) => id !== 'all'));

function isQuestion(q: unknown): q is Question {
  if (!q || typeof q !== 'object') return false;
  const v = q as Question;
  return (
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    CATEGORY_IDS.has(v.category) &&
    typeof v.summary === 'string' &&
    typeof v.scripture?.text === 'string' &&
    Array.isArray(v.sections)
  );
}

function fromRow(row: QuestionRow): Question | null {
  const q = {
    id: row.id,
    title: row.title,
    category: row.category as CategoryId,
    readMinutes: Number(row.read_minutes) || 2,
    summary: row.summary,
    scripture: { text: row.scripture_text, reference: row.scripture_reference },
    sections: Array.isArray(row.sections) ? row.sections : [],
    tiktokUrl: row.tiktok_url ?? undefined,
  };
  return isQuestion(q) ? q : null;
}

async function readCache(): Promise<Question[] | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const list = parsed.filter(isQuestion);
    return list.length > 0 ? list : null;
  } catch {
    return null;
  }
}

/**
 * Порядок: Supabase → кэш последней успешной загрузки → встроенный data/questions.ts.
 * Приложение всегда получает непустой список.
 */
export async function fetchQuestions(): Promise<Question[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const list = (data as QuestionRow[]).map(fromRow).filter((q): q is Question => q !== null);
      if (list.length > 0) {
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(list));
        return list;
      }
    } catch (e) {
      console.warn('[questionsService] Supabase недоступен, используется кэш/локальные данные:', e);
    }
    const cached = await readCache();
    if (cached) return cached;
  }
  return LOCAL_QUESTIONS;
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
      ...item.sections.flatMap((s) => [
        s.heading,
        ...s.paragraphs,
        s.scripture?.text ?? '',
        s.scripture?.reference ?? '',
      ]),
    ]
      .map(normalize)
      .join('\n');
    return haystack.includes(q);
  });
}
