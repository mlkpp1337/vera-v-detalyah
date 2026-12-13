import React from 'react';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { ANDROID_WIDGET_NAME, APP_GROUP, type WidgetPayload } from './shared';
import { WidgetBridge, type WidgetLink } from '../../modules/widget-bridge';

let lastIosLink: WidgetLink | null = null;
const linkListeners = new Set<(l: WidgetLink) => void>();

/** Итог последней записи для iOS-виджета: какие группы есть в подписи и куда данные реально дошли. null — ещё не писали. */
export function getIosWidgetLink(): WidgetLink | null {
  return lastIosLink;
}

export function onIosWidgetLink(cb: (l: WidgetLink) => void): () => void {
  linkListeners.add(cb);
  return () => linkListeners.delete(cb);
}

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

/** Достаёт группы приложений из XML-части профиля подписи (бинарная обёртка CMS, сам plist — ASCII). */
export function parseAppGroups(provision: string): string[] {
  const m = provision.match(/<key>com\.apple\.security\.application-groups<\/key>\s*<array>([\s\S]*?)<\/array>/);
  if (!m) return [];
  return Array.from(m[1].matchAll(/<string>([^<]+)<\/string>/g), (x) => x[1].trim()).filter((g) => g.startsWith('group.'));
}

let iosGroups: string[] | null = null;

/**
 * Sideloadly/AltStore при переподписи меняют имя группы (например, дописывают ID команды).
 * Если писать в старое имя, iOS молча сохраняет данные только в контейнер приложения — виджет их не видит.
 * Поэтому пишем во все группы из реального профиля плюс в исходную.
 */
async function resolveIosGroups(): Promise<string[]> {
  if (iosGroups) return iosGroups;
  const found: string[] = [];
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { File, Paths } = require('expo-file-system');
    const f = new File(Paths.bundle, 'embedded.mobileprovision');
    if (f.exists) {
      const bytes: Uint8Array = await f.bytes();
      let s = '';
      for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      found.push(...parseAppGroups(s));
    }
  } catch (e) {
    console.warn('[widgets] provision read failed', e);
  }
  iosGroups = Array.from(new Set([...found, APP_GROUP]));
  return iosGroups;
}

export function publishToWidgets(payload: WidgetPayload): void {
  if (isExpoGo) return;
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
    } else if (Platform.OS === 'ios' && WidgetBridge) {
      // Свой модуль: сам находит группу, которую выдал Sideloadly, и проверяет, что её контейнер доступен.
      const link = WidgetBridge.publish(JSON.stringify(payload), APP_GROUP);
      lastIosLink = link;
      for (const cb of linkListeners) cb(link);
    } else if (Platform.OS === 'ios') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { ExtensionStorage } = require('@bacons/apple-targets');
      const json = JSON.stringify(payload);
      resolveIosGroups()
        .then((groups) => {
          for (const g of groups) new ExtensionStorage(g).set('streak', json);
          ExtensionStorage.reloadWidget();
        })
        .catch((e) => console.warn('[widgets] update failed', e));
    }
  } catch (e) {
    console.warn('[widgets] update failed', e);
  }
}
