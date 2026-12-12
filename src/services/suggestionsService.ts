import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import type { Lang } from '../i18n/strings';

const LOCAL_KEY = 'suggestions_local_v1';

export type SuggestionResult = { savedTo: 'cloud' | 'local' };

type LocalSuggestion = { text: string; lang: Lang; createdAt: string };

async function readLocal(): Promise<LocalSuggestion[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as LocalSuggestion[]) : [];
  } catch {
    return [];
  }
}

async function insertCloud(text: string, lang: Lang): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  const { error } = await supabase
    .from('suggestions')
    .insert({ text, lang, user_id: user?.id ?? null, email: user?.email ?? null });
  if (error) console.warn('[suggestionsService] Не удалось отправить в Supabase:', error.message);
  return !error;
}

/** Отправляет вопрос в Supabase; если облако недоступно — сохраняет на устройстве и дошлёт позже. */
export async function submitSuggestion(rawText: string, lang: Lang): Promise<SuggestionResult> {
  const text = rawText.trim().slice(0, 1000);
  if (!text) throw new Error('empty');
  if (await insertCloud(text, lang)) {
    flushPendingSuggestions().catch(() => undefined);
    return { savedTo: 'cloud' };
  }
  const list = await readLocal();
  list.push({ text, lang, createdAt: new Date().toISOString() });
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(-200)));
  return { savedTo: 'local' };
}

/** Досылает вопросы, сохранённые без сети или до подключения Supabase. */
export async function flushPendingSuggestions(): Promise<void> {
  if (!supabase) return;
  const list = await readLocal();
  if (list.length === 0) return;
  const rest: LocalSuggestion[] = [];
  for (const s of list) {
    if (!(await insertCloud(s.text, s.lang ?? 'ru'))) rest.push(s);
  }
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(rest));
}
