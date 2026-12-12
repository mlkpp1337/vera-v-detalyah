import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchQuestions, findLocalQuestion } from '../services/questionsService';
import { flushPendingSuggestions } from '../services/suggestionsService';
import type { Question } from '../types';
import { useSettings } from './Settings';

const BOOKMARKS_KEY = 'bookmarks_v1';
const BOOKMARK_CACHE_KEY = 'bookmarks_cache_v1';

type AppDataValue = {
  questions: Question[];
  /** true — на языке приложения разборов нет, показаны русские. */
  fallback: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  getQuestion: (id: string) => Question | undefined;
  bookmarks: string[];
  isBookmarked: (id: string) => boolean;
  toggleBookmark: (id: string) => void;
};

const AppDataContext = createContext<AppDataValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { lang, ready } = useSettings();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [fallback, setFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  // Копии сохранённых облачных разборов — чтобы закладки открывались без сети и на другом языке.
  const [bookmarkCache, setBookmarkCache] = useState<Record<string, Question>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchQuestions(lang);
      setQuestions(res.questions);
      setFallback(res.fallback);
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    if (ready) refresh();
  }, [ready, refresh]);

  useEffect(() => {
    flushPendingSuggestions().catch(() => undefined);
    Promise.all([AsyncStorage.getItem(BOOKMARKS_KEY), AsyncStorage.getItem(BOOKMARK_CACHE_KEY)])
      .then(([rawIds, rawCache]) => {
        const ids: unknown = rawIds ? JSON.parse(rawIds) : [];
        if (Array.isArray(ids)) setBookmarks(ids.filter((x): x is string => typeof x === 'string'));
        const cache: unknown = rawCache ? JSON.parse(rawCache) : {};
        if (cache && typeof cache === 'object') setBookmarkCache(cache as Record<string, Question>);
      })
      .catch(() => undefined);
  }, []);

  const getQuestion = useCallback(
    (id: string) => questions.find((q) => q.id === id) ?? bookmarkCache[id] ?? findLocalQuestion(id),
    [questions, bookmarkCache],
  );

  const toggleBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => {
        const removing = prev.includes(id);
        const next = removing ? prev.filter((x) => x !== id) : [id, ...prev];
        AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next)).catch(() => undefined);
        setBookmarkCache((cache) => {
          const q = questions.find((x) => x.id === id);
          const nextCache = { ...cache };
          if (removing) delete nextCache[id];
          else if (q) nextCache[id] = q;
          AsyncStorage.setItem(BOOKMARK_CACHE_KEY, JSON.stringify(nextCache)).catch(() => undefined);
          return nextCache;
        });
        return next;
      });
    },
    [questions],
  );

  const value = useMemo<AppDataValue>(
    () => ({
      questions,
      fallback,
      loading,
      refresh,
      getQuestion,
      bookmarks,
      isBookmarked: (id) => bookmarks.includes(id),
      toggleBookmark,
    }),
    [questions, fallback, loading, refresh, getQuestion, bookmarks, toggleBookmark],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
