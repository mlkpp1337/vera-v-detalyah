import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import type { Lang } from '../i18n/strings';
import { supabase } from './supabase';

/** Канал Android для сообщений и заявок (id должен совпадать с channelId в supabase/functions/push). */
export const PUSH_CHANNEL = 'messages';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Project ID с expo.dev — появляется в сборке, когда задан EAS_PROJECT_ID (см. app.config.js). */
function projectId(): string | null {
  const id = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  return typeof id === 'string' && id.length > 0 ? id : null;
}

/** Push работает только на Android: на iOS без платного аккаунта Apple права на уведомления нет. */
export function pushSupported(): boolean {
  return Platform.OS === 'android' && !isExpoGo && Device.isDevice && projectId() !== null && supabase !== null;
}

// Пока приложение на экране, системное уведомление не показываем: там уже есть своя плашка сверху.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let registeredToken: string | null = null;

/** Спрашивает разрешение, получает токен Expo и сохраняет его в Supabase. Возвращает false, если push недоступен или запрещён. */
export async function registerPush(lang: Lang): Promise<boolean> {
  const pid = projectId();
  if (!pushSupported() || !pid || !supabase) return false;
  await Notifications.setNotificationChannelAsync(PUSH_CHANNEL, {
    name: 'Сообщения',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 120, 200],
    lightColor: '#F5A623',
  });
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: pid });
  if (!/^Expo(nent)?PushToken\[.+\]$/.test(token)) return false;
  // Через функцию: если на этом телефоне раньше был другой аккаунт, токен переходит к текущему.
  const { error } = await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS, p_lang: lang });
  if (error) throw error;
  registeredToken = token;
  return true;
}

/** Перед выходом из аккаунта: этот телефон больше не получает уведомления для него. */
export async function unregisterPush(): Promise<void> {
  if (!supabase || !registeredToken) return;
  const token = registeredToken;
  registeredToken = null;
  await supabase.rpc('unregister_push_token', { p_token: token });
}

export type PushData = { type?: string; userId?: string; name?: string };

export function pushDataOf(r: Notifications.NotificationResponse | null | undefined): PushData | null {
  const d = r?.notification.request.content.data as PushData | undefined;
  return d && typeof d.userId === 'string' ? d : null;
}
