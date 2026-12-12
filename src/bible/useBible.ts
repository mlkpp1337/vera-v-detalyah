import { useEffect, useState } from 'react';
import { DEFAULT_TRANSLATION, useSettings } from '../context/Settings';
import { loadBible } from './store';
import type { BibleData } from './types';

/** Текущий перевод Библии (по языку приложения). Если выбранный перевод удалён — откатывается на встроенный. */
export function useBible(): { data: BibleData | null; loading: boolean; error: boolean } {
  const { translation, lang } = useSettings();
  const [data, setData] = useState<BibleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    loadBible(translation)
      .catch(() => loadBible(DEFAULT_TRANSLATION[lang]))
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [translation, lang]);

  return { data, loading, error };
}
