import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { computeStats, sanitizeState } from '../services/streak';
import type { Lang } from '../i18n/strings';
import { StreakWidget } from './StreakWidget';
import { ANDROID_WIDGET_NAME, buildPayload } from './shared';

// Ключи совпадают с context/Streak.tsx и context/Settings.tsx (здесь без React-контекста — headless JS).
async function loadPayload() {
  const [rawStreak, rawSettings] = await Promise.all([
    AsyncStorage.getItem('streak_v1'),
    AsyncStorage.getItem('settings_v2'),
  ]);
  let lang: Lang = 'ru';
  try {
    const s = rawSettings ? JSON.parse(rawSettings) : null;
    if (s && (s.lang === 'en' || s.lang === 'kk')) lang = s.lang;
  } catch {
    lang = 'ru';
  }
  let state = { days: [] as string[] };
  try {
    state = sanitizeState(rawStreak ? JSON.parse(rawStreak) : null);
  } catch {
    state = { days: [] };
  }
  return buildPayload(computeStats(state, new Date()), lang);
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
