import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translate, type Lang, type StringKey } from '../i18n/strings';
import { themes, type Theme, type ThemeName } from '../theme/colors';

const KEY = 'settings_v2';

/** Перевод Библии по умолчанию для языка приложения. Казахского перевода со свободной лицензией нет — берём синодальный. */
export const DEFAULT_TRANSLATION: Record<Lang, string> = { ru: 'synodal', en: 'kjv', kk: 'synodal' };

export type ReadingPosition = { translation: string; book: number; chapter: number };

type Stored = {
  lang: Lang;
  theme: ThemeName;
  translationByLang: Record<Lang, string>;
  lastRead: ReadingPosition | null;
};

const DEFAULTS: Stored = {
  lang: 'ru',
  theme: 'sky',
  translationByLang: { ...DEFAULT_TRANSLATION },
  lastRead: null,
};

type SettingsValue = Stored & {
  ready: boolean;
  theme_: Theme;
  translation: string;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  setLang: (l: Lang) => void;
  setTheme: (n: ThemeName) => void;
  setTranslation: (id: string) => void;
  setLastRead: (p: ReadingPosition) => void;
};

const Ctx = createContext<SettingsValue | null>(null);

function sanitize(raw: unknown): Stored {
  if (!raw || typeof raw !== 'object') return DEFAULTS;
  const r = raw as Partial<Stored>;
  const lang: Lang = r.lang === 'en' || r.lang === 'kk' || r.lang === 'ru' ? r.lang : 'ru';
  const theme: ThemeName = r.theme && r.theme in themes ? r.theme : 'sky';
  const tbl = { ...DEFAULT_TRANSLATION, ...(r.translationByLang ?? {}) };
  const lr = r.lastRead;
  const lastRead =
    lr && typeof lr.translation === 'string' && Number.isInteger(lr.book) && Number.isInteger(lr.chapter) ? lr : null;
  return { lang, theme, translationByLang: tbl, lastRead };
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Stored>(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => setState(sanitize(raw ? JSON.parse(raw) : null)))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((patch: (s: Stored) => Stored) => {
    setState((prev) => {
      const next = patch(prev);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  const value = useMemo<SettingsValue>(
    () => ({
      ...state,
      ready,
      theme_: themes[state.theme],
      translation: state.translationByLang[state.lang] ?? DEFAULT_TRANSLATION[state.lang],
      t: (key, vars) => translate(state.lang, key, vars),
      setLang: (lang) => update((s) => ({ ...s, lang })),
      setTheme: (theme) => update((s) => ({ ...s, theme })),
      setTranslation: (id) => update((s) => ({ ...s, translationByLang: { ...s.translationByLang, [s.lang]: id } })),
      setLastRead: (p) => update((s) => ({ ...s, lastRead: p })),
    }),
    [state, ready, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSettings must be used inside SettingsProvider');
  return v;
}

export function useTheme(): Theme {
  return useSettings().theme_;
}

/** Стили, пересчитываемые при смене темы. */
export function useThemedStyles<T>(factory: (t: Theme) => T): T {
  const theme = useTheme();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => factory(theme), [theme]);
}
