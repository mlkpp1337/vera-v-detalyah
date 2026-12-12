import { supabase } from './supabase';
import { fromRow, toRow, type QuestionRow } from './questionsService';
import type { Question } from '../types';

export type Suggestion = { id: number; text: string; lang: string | null; createdAt: string; email: string | null };

function client() {
  if (!supabase) throw new Error('Supabase не подключён');
  return supabase;
}

/** Доступ ограничен на сервере политиками RLS (только role = admin), здесь — только запросы. */
export async function listSuggestions(): Promise<Suggestion[]> {
  const { data, error } = await client()
    .from('suggestions')
    .select('id, text, lang, created_at, email')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id as number,
    text: r.text as string,
    lang: (r.lang as string | null) ?? null,
    createdAt: r.created_at as string,
    email: (r.email as string | null) ?? null,
  }));
}

export async function deleteSuggestion(id: number): Promise<void> {
  const { error } = await client().from('suggestions').delete().eq('id', id);
  if (error) throw error;
}

export async function listAllQuestions(): Promise<Question[]> {
  const { data, error } = await client().from('questions').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data as QuestionRow[]).map(fromRow).filter((q): q is Question => q !== null);
}

export async function saveQuestion(q: Question): Promise<void> {
  const { error } = await client().from('questions').upsert(toRow(q));
  if (error) throw error;
}

export async function deleteQuestion(id: string): Promise<void> {
  const { error } = await client().from('questions').delete().eq('id', id);
  if (error) throw error;
}
