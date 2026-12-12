import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const LOCAL_KEY = 'suggestions_local_v1';

export type SuggestionResult = { savedTo: 'cloud' | 'local' };

type LocalSuggestion = { text: string; createdAt: string };

async function saveLocal(text: string): Promise<void> {
  const raw = await AsyncStorage.getItem(LOCAL_KEY);
  let list: LocalSuggestion[] = [];
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) list = parsed as LocalSuggestion[];
  } catch {
    list = [];
  }
  list.push({ text, createdAt: new Date().toISOString() });
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(-200)));
}

/** Отправляет вопрос в Supabase; если облако не подключено или недоступно — сохраняет на устройстве. */
export async function submitSuggestion(rawText: string): Promise<SuggestionResult> {
  const text = rawText.trim().slice(0, 1000);
  if (!text) throw new Error('empty');
  if (supabase) {
    const { error } = await supabase.from('suggestions').insert({ text });
    if (!error) return { savedTo: 'cloud' };
    console.warn('[suggestionsService] Не удалось отправить в Supabase:', error.message);
  }
  await saveLocal(text);
  return { savedTo: 'local' };
}
