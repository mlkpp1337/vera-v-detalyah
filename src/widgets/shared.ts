import { translate, type Lang } from '../i18n/strings';
import type { StreakStats } from '../services/streak';

export const APP_GROUP = 'group.com.veravdetalyah.app';
export const ANDROID_WIDGET_NAME = 'Streak';

/** Плоские данные для виджетов (iOS читает их из UserDefaults группы приложений). */
export type WidgetPayload = {
  current: number;
  best: number;
  todayDone: number;
  /** 7 символов: 1 — звезда получена, 0 — нет; от самого старого дня к сегодняшнему. */
  last7: string;
  /** Подписи дней недели через запятую в том же порядке. */
  days: string;
  title: string;
  label: string;
  appName: string;
};

export function buildPayload(stats: StreakStats, lang: Lang): WidgetPayload {
  const week = translate(lang, 'week.short').split(',');
  return {
    current: stats.current,
    best: stats.best,
    todayDone: stats.todayDone ? 1 : 0,
    last7: stats.last7.map((d) => (d.done ? '1' : '0')).join(''),
    days: stats.last7.map((d) => week[d.weekday] ?? '').join(','),
    title: translate(lang, 'profile.streakTitle'),
    label: translate(lang, 'profile.streakBest'),
    appName: translate(lang, 'app.name'),
  };
}
