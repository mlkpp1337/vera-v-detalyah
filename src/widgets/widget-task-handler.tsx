import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { computeStats, sanitizeState } from '../services/streak';
import type { Lang } from '../i18n/strings';
import { StreakWidget } from './StreakWidget';
import { ANDROID_WIDGET_NAME, buildPayload, VERSES_KEY } from './shared';
import type { DailyVerse } from './dailyVerse';

// Ключи совпадают с context/Streak.tsx и context/Settings.tsx (здесь без React-контекста — headless JS).
async function loadPayload() {
  const [rawStreak, rawSettings, rawVerses] = await Promise.all([
    AsyncStorage.getItem('streak_v1'),
    AsyncStorage.getItem('settings_v2'),
    AsyncStorage.getItem(VERSES_KEY),
  ]);
  let verses: DailyVerse[] = [];
  try {
    const v: unknown = rawVerses ? JSON.parse(rawVerses) : [];
    if (Array.isArray(v)) verses = v.filter((x) => x && typeof x.d === 'string' && typeof x.t === 'string' && typeof x.r === 'string');
  } catch {
    verses = [];
  }
  let lang: Lang = 'ru';
  try {
    const s = rawSettings ? JSON.parse(rawSettings) : null;
    if (s && (s.lang === 'en' || s.lang === 'kk')) lang = s.lang;
  } catch {
    lang = 'ru';
  }
  let state = { days: [] as string[] };
  let signedIn = false;
  try {
    const raw = rawStreak ? JSON.parse(rawStreak) : null;
    // Серия ведётся только в аккаунте; старый формат без signedIn — до входа, звёзд не показываем.
    signedIn = !!raw && raw.signedIn === true;
    state = signedIn ? sanitizeState(raw) : { days: [] };
  } catch {
    state = { days: [] };
  }
  const now = new Date();
  return buildPayload(computeStats(state, now), lang, state.days, verses, signedIn, now);
}

export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  if (props.widgetInfo.widgetName !== ANDROID_WIDGET_NAME) return;
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(<StreakWidget data={await loadPayload()} />);
      break;
    default:
      break;
  }
}
