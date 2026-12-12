import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchQuestions } from '../services/questionsService';
import { LOCAL_QUESTIONS } from '../data/questions';
import type { Question } from '../types';

const BOOKMARKS_KEY = 'bookmarks_v1';

type AppDataValue = {
  questions: Question[];
  loading: boolean;
  refresh: () => Promise<void>;
  getQuestion: (id: string) => Question | undefined;
  bookmarks: string[];
  isBookmarked: (id: string) => boolean;
  toggleBookmark: (id: string) => void;
};

const AppDataContext = createContext<AppDataValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [questions, setQuestions] = useState<Question[]>(LOCAL_QUESTIONS);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setQuestions(await fetchQuestions());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    AsyncStorage.getItem(BOOKMARKS_KEY)
      .then((raw) => {
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) setBookmarks(parsed.filter((x): x is string => typeof x === 'string'));
      })
      .catch(() => setBookmarks([]));
  }, [refresh]);

  const toggleBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  const value = useMemo<AppDataValue>(
    () => ({
      questions,
      loading,
      refresh,
      getQuestion: (id) => questions.find((q) => q.id === id) ?? LOCAL_QUESTIONS.find((q) => q.id === id),
      bookmarks,
      isBookmarked: (id) => bookmarks.includes(id),
      toggleBookmark,
    }),
    [questions, loading, refresh, bookmarks, toggleBookmark],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
