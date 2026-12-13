import { supabase } from './supabase';
import { sanitizeState, type StreakState } from './streak';

/** Объединяет дни со звездой: звёзды только добавляются, поэтому слияние без конфликтов. */
export function mergeStates(a: StreakState, b: StreakState): StreakState {
  return sanitizeState({ days: [...a.days, ...b.days] });
}

/** Серия из аккаунта (таблица public.streaks). null — сервер недоступен или таблицы ещё нет. */
export async function fetchRemoteStreak(userId: string): Promise<StreakState | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('streaks').select('days').eq('user_id', userId).maybeSingle();
  if (error) {
    console.warn('[streak] fetch failed', error.message);
    return null;
  }
  return sanitizeState(data ? { days: data.days } : null);
}

export async function pushRemoteStreak(userId: string, state: StreakState): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('streaks')
    .upsert({ user_id: userId, days: state.days, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) console.warn('[streak] push failed', error.message);
  return !error;
}
