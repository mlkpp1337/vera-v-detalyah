import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { computeStats, markDay, QUALIFY_SECONDS, sanitizeState, type StreakState, type StreakStats } from '../services/streak';
import { fetchRemoteStreak, mergeStates, pushRemoteStreak } from '../services/streakSync';
import { publishToWidgets } from '../widgets/bridge';
import { buildVerseSchedule, type DailyVerse } from '../widgets/dailyVerse';
import { buildPayload, VERSES_KEY } from '../widgets/shared';
import { loadBible } from '../bible/store';
import { DEFAULT_TRANSLATION, useSettings } from './Settings';
import { useAuth } from './Auth';

/** Серия текущего аккаунта для Android-виджета (headless JS читает её без React): { days, signedIn }. */
export const STREAK_KEY = 'streak_v1';
/** Локальная копия серии конкретного аккаунта: работает без сети, сервер — источник при переустановке. */
const userKey = (uid: string) => `streak_user_${uid}`;
const INSTALL_KEY = 'install_id_v1';
const TICK_MS = 5000;
const EMPTY: StreakState = { days: [] };

type StreakValue = {
  stats: StreakStats;
  /** Серия ведётся только в аккаунте. */
  signedIn: boolean;
  /** Секунды текущего непрерывного сеанса (сбрасываются при уходе из приложения). */
  sessionSeconds: number;
};

const Ctx = createContext<StreakValue | null>(null);

function parse(raw: string | null): StreakState {
  try {
    return sanitizeState(raw ? JSON.parse(raw) : null);
  } catch {
    return EMPTY;
  }
}

/** Звёзды, накопленные до привязки серии к аккаунту (в STREAK_KEY без поля signedIn). Отдаём первому вошедшему аккаунту. */
async function takeLegacy(): Promise<StreakState> {
  const raw = await AsyncStorage.getItem(STREAK_KEY);
  if (!raw) return EMPTY;
  try {
    const v = JSON.parse(raw);
    if (v && typeof v === 'object' && !('signedIn' in v)) return sanitizeState(v);
  } catch {
    return EMPTY;
  }
  return EMPTY;
}

async function installId(): Promise<string> {
  const saved = await AsyncStorage.getItem(INSTALL_KEY);
  if (saved) return saved;
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  await AsyncStorage.setItem(INSTALL_KEY, id);
  return id;
}

export function StreakProvider({ children }: { children: React.ReactNode }) {
  const { lang, translation } = useSettings();
  const { session, loading: authLoading } = useAuth();
  const userId = session?.user.id ?? null;
  const [verses, setVerses] = useState<DailyVerse[] | null>(null);
  const [state, setState] = useState<StreakState>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [verseSeed, setVerseSeed] = useState<string | null>(null);
  const sessionStart = useRef<number | null>(AppState.currentState === 'active' ? Date.now() : null);
  const userRef = useRef<string | null>(null);
  userRef.current = userId;

  // Смена аккаунта: локальная копия сразу, потом слияние с сервером. Без входа серии нет.
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    setLoaded(false);
    if (!userId) {
      setState(EMPTY);
      AsyncStorage.setItem(STREAK_KEY, JSON.stringify({ days: [], signedIn: false })).catch(() => undefined);
      setLoaded(true);
      return;
    }
    (async () => {
      const [local, legacy] = await Promise.all([AsyncStorage.getItem(userKey(userId)).then(parse), takeLegacy()]);
      let merged = mergeStates(local, legacy);
      if (cancelled) return;
      setState(merged);
      setLoaded(true);
      const remote = await fetchRemoteStreak(userId);
      if (cancelled) return;
      if (remote) {
        merged = mergeStates(merged, remote);
        setState((prev) => mergeStates(prev, merged));
        if (merged.days.length !== remote.days.length) await pushRemoteStreak(userId, merged);
      }
      await AsyncStorage.setItem(userKey(userId), JSON.stringify(merged));
      await AsyncStorage.setItem(STREAK_KEY, JSON.stringify({ days: merged.days, signedIn: true }));
    })().catch((e) => {
      console.warn('[streak] load failed', e);
      if (!cancelled) setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, authLoading]);

  const qualify = useCallback(() => {
    const uid = userRef.current;
    if (!uid) return;
    setState((prev) => {
      const next = markDay(prev, new Date());
      if (next !== prev) {
        AsyncStorage.setItem(userKey(uid), JSON.stringify(next)).catch(() => undefined);
        AsyncStorage.setItem(STREAK_KEY, JSON.stringify({ days: next.days, signedIn: true })).catch(() => undefined);
        pushRemoteStreak(uid, next).catch(() => undefined);
      }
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

  // У каждого свой стих дня: зерно — аккаунт, а без входа — случайный номер установки.
  useEffect(() => {
    if (authLoading) return;
    if (userId) setVerseSeed(userId);
    else installId().then(setVerseSeed).catch(() => setVerseSeed('anon'));
  }, [userId, authLoading]);

  // Стихи дня для виджета: из текущего перевода, на три недели вперёд. Библию грузим с задержкой, чтобы не тормозить запуск.
  const todayKey = stats.last7[6].key;
  useEffect(() => {
    if (!verseSeed) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      loadBible(translation)
        .catch(() => loadBible(DEFAULT_TRANSLATION[lang]))
        .then((data) => {
          if (cancelled) return;
          const list = buildVerseSchedule(data, new Date(), verseSeed);
          AsyncStorage.setItem(VERSES_KEY, JSON.stringify(list)).catch(() => undefined);
          setVerses(list);
        })
        .catch(() => {
          if (!cancelled) setVerses([]);
        });
    }, 2500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [translation, lang, todayKey, verseSeed]);

  const signedIn = !!userId;
  useEffect(() => {
    if (loaded && verses !== null) publishToWidgets(buildPayload(stats, lang, state.days, verses, signedIn));
    // Виджет обновляем только при изменении значимых полей.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, stats.current, stats.best, stats.todayDone, todayKey, lang, verses, signedIn]);

  const value = useMemo(() => ({ stats, signedIn, sessionSeconds }), [stats, signedIn, sessionSeconds]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStreak(): StreakValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStreak must be used inside StreakProvider');
  return v;
}
