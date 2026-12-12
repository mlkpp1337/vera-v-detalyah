import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { computeStats, markDay, QUALIFY_SECONDS, sanitizeState, type StreakState, type StreakStats } from '../services/streak';
import { publishStreakToWidgets } from '../widgets/bridge';
import { useSettings } from './Settings';

export const STREAK_KEY = 'streak_v1';
const TICK_MS = 5000;

type StreakValue = {
  stats: StreakStats;
  /** Секунды текущего непрерывного сеанса (сбрасываются при уходе из приложения). */
  sessionSeconds: number;
};

const Ctx = createContext<StreakValue | null>(null);

export function StreakProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useSettings();
  const [state, setState] = useState<StreakState>({ days: [] });
  const [loaded, setLoaded] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const sessionStart = useRef<number | null>(AppState.currentState === 'active' ? Date.now() : null);

  useEffect(() => {
    AsyncStorage.getItem(STREAK_KEY)
      .then((raw) => setState(sanitizeState(raw ? JSON.parse(raw) : null)))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  const qualify = useCallback(() => {
    setState((prev) => {
      const next = markDay(prev, new Date());
      if (next !== prev) AsyncStorage.setItem(STREAK_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  // «5 минут не выходя»: считаем непрерывное время в активном состоянии, уход в фон обнуляет сеанс.
  useEffect(() => {
    const onChange = (s: AppStateStatus) => {
      if (s === 'active') {
        sessionStart.current = Date.now();
        setSessionSeconds(0);
        setNow(new Date());
      } else {
        sessionStart.current = null;
        setSessionSeconds(0);
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    const timer = setInterval(() => {
      if (sessionStart.current === null) return;
      const secs = Math.floor((Date.now() - sessionStart.current) / 1000);
      setSessionSeconds(secs);
      setNow(new Date());
      if (secs >= QUALIFY_SECONDS) qualify();
    }, TICK_MS);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [qualify]);

  const stats = useMemo(() => computeStats(state, now), [state, now]);

  useEffect(() => {
    if (loaded) publishStreakToWidgets(stats, lang);
    // Виджет обновляем только при изменении значимых полей.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, stats.current, stats.best, stats.todayDone, stats.last7[6].key, lang]);

  const value = useMemo(() => ({ stats, sessionSeconds }), [stats, sessionSeconds]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStreak(): StreakValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStreak must be used inside StreakProvider');
  return v;
}
