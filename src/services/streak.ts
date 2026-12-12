/** Чистая логика серии дней: без React и хранилища, чтобы проверять отдельно. */

export const QUALIFY_SECONDS = 5 * 60;

export type StreakState = {
  /** Дни (локальная дата YYYY-MM-DD), когда пользователь провёл в приложении 5 минут подряд. Отсортированы. */
  days: string[];
};

export type StreakStats = {
  current: number;
  best: number;
  total: number;
  todayDone: boolean;
  /** Последние 7 дней, от самого старого к сегодняшнему. */
  last7: { key: string; done: boolean; weekday: number }[];
};

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function sanitizeState(raw: unknown): StreakState {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as StreakState).days)) return { days: [] };
  const days = Array.from(new Set((raw as StreakState).days.filter((k) => typeof k === 'string' && KEY_RE.test(k)))).sort();
  return { days: days.slice(-1000) };
}

export function markDay(state: StreakState, now: Date): StreakState {
  const k = dateKey(now);
  if (state.days.includes(k)) return state;
  return { days: [...state.days, k].sort().slice(-1000) };
}

export function computeStats(state: StreakState, now: Date): StreakStats {
  const set = new Set(state.days);
  const today = dateKey(now);
  const todayDone = set.has(today);

  // Текущая серия: от сегодня (если звезда есть) или от вчера — серия ещё не прервана, пока день не кончился.
  let current = 0;
  let cursor = todayDone ? now : addDays(now, -1);
  while (set.has(dateKey(cursor))) {
    current++;
    cursor = addDays(cursor, -1);
  }

  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of state.days) {
    const [y, m, d] = k.split('-').map(Number);
    const cur = new Date(y, m - 1, d);
    run = prev && dateKey(addDays(prev, 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = cur;
  }

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(now, i - 6);
    // 0 = понедельник
    return { key: dateKey(day), done: set.has(dateKey(day)), weekday: (day.getDay() + 6) % 7 };
  });

  return { current, best: Math.max(best, current), total: set.size, todayDone, last7 };
}
