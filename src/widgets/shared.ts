import { translate, type Lang } from '../i18n/strings';
import type { StreakStats } from '../services/streak';
import { verseFor, type DailyVerse } from './dailyVerse';
import { dayWord, daysCount } from '../i18n/plural';

export const APP_GROUP = 'group.com.veravdetalyah.app';
export const ANDROID_WIDGET_NAME = 'Streak';
/** Расписание стихов дня для Android-виджета (headless JS читает его без React). */
export const VERSES_KEY = 'widget_verses_v1';

/** Плоские данные для виджетов (iOS читает их из UserDefaults группы приложений). */
export type WidgetPayload = {
  current: number;
  best: number;
  /** 0 — не вошёл в аккаунт: серии нет, виджет показывает подсказку и стих. */
  signedIn: number;
  signInHint: string;
  todayDone: number;
  /** 7 символов: 1 — звезда получена, 0 — нет; от самого старого дня к сегодняшнему. */
  last7: string;
  /** Подписи дней недели через запятую в том же порядке. */
  days: string;
  /** «дней подряд» уже в форме для current (Android); iOS склоняет сам по lang и inRow. */
  title: string;
  label: string;
  lang: Lang;
  inRow: string;
  /** «Лучшая серия: 12 дней». */
  bestText: string;
  appName: string;
  /** Дни со звездой (YYYY-MM-DD через запятую, последние 400): iOS-виджет сам пересчитывает серию после полуночи. */
  doneDays: string;
  /** Подписи Пн..Вс через запятую. */
  weekLabels: string;
  verseTitle: string;
  /** Стих на сегодня (на момент сборки данных). */
  verseText: string;
  verseRef: string;
  /** Стихи на ближайшие дни. */
  verses: DailyVerse[];
};

export function buildPayload(stats: StreakStats, lang: Lang, doneDays: string[], verses: DailyVerse[], signedIn: boolean, now = new Date()): WidgetPayload {
  const week = translate(lang, 'week.short').split(',');
  const today = verseFor(verses, now);
  return {
    current: stats.current,
    best: stats.best,
    signedIn: signedIn ? 1 : 0,
    signInHint: translate(lang, 'widget.signIn'),
    todayDone: stats.todayDone ? 1 : 0,
    last7: stats.last7.map((d) => (d.done ? '1' : '0')).join(''),
    days: stats.last7.map((d) => week[d.weekday] ?? '').join(','),
    title: `${dayWord(lang, stats.current)} ${translate(lang, 'streak.inRow')}`,
    label: translate(lang, 'profile.streakBest'),
    lang,
    inRow: translate(lang, 'streak.inRow'),
    bestText: `${translate(lang, 'profile.streakBest')}: ${daysCount(lang, stats.best)}`,
    appName: translate(lang, 'app.name'),
    doneDays: doneDays.slice(-400).join(','),
    weekLabels: week.join(','),
    verseTitle: translate(lang, 'widget.verseTitle'),
    verseText: today?.t ?? '',
    verseRef: today?.r ?? '',
    verses,
  };
}
