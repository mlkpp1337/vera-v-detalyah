import React from 'react';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { Lang } from '../i18n/strings';
import type { StreakStats } from '../services/streak';
import { ANDROID_WIDGET_NAME, APP_GROUP, buildPayload } from './shared';

// В Expo Go нативных модулей виджетов нет — там просто ничего не делаем.
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/**
 * Android: открывает системное окно «Добавить виджет на главный экран».
 * 'pinned' — лаунчер принял запрос; 'manual' — нужно добавить руками (iOS не даёт API, старый лаунчер); 'expo-go' — виджетов нет.
 */
export async function requestAddWidget(): Promise<'pinned' | 'manual' | 'expo-go'> {
  if (isExpoGo) return 'expo-go';
  if (Platform.OS !== 'android') return 'manual';
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requestPinWidget } = require('react-native-android-widget');
    return (await requestPinWidget({ widgetName: ANDROID_WIDGET_NAME })) ? 'pinned' : 'manual';
  } catch (e) {
    console.warn('[widgets] pin failed', e);
    return 'manual';
  }
}

export function publishStreakToWidgets(stats: StreakStats, lang: Lang): void {
  if (isExpoGo) return;
  const payload = buildPayload(stats, lang);
  try {
    if (Platform.OS === 'android') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { requestWidgetUpdate } = require('react-native-android-widget');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { StreakWidget } = require('./StreakWidget');
      requestWidgetUpdate({
        widgetName: ANDROID_WIDGET_NAME,
        renderWidget: () => React.createElement(StreakWidget, { data: payload }),
      }).catch(() => undefined);
    } else if (Platform.OS === 'ios') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { ExtensionStorage } = require('@bacons/apple-targets');
      const storage = new ExtensionStorage(APP_GROUP);
      storage.set('streak', JSON.stringify(payload));
      ExtensionStorage.reloadWidget();
    }
  } catch (e) {
    console.warn('[widgets] update failed', e);
  }
}
