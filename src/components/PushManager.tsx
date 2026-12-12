import { useEffect } from 'react';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useAuth } from '../context/Auth';
import { useSettings } from '../context/Settings';
import { pushDataOf, pushSupported, registerPush, type PushData } from '../services/push';

function openFrom(d: PushData | null) {
  if (!d?.userId) return;
  if (d.type === 'request') router.push('/friends');
  else router.push({ pathname: '/chat/[id]', params: { id: d.userId, name: d.name ?? '' } });
}

/** Регистрирует телефон для push после входа и открывает нужный чат по нажатию на уведомление. Ничего не рисует. */
export function PushManager() {
  const { profile } = useAuth();
  const { lang } = useSettings();
  const userId = profile?.id ?? null;

  useEffect(() => {
    if (!userId || !pushSupported()) return;
    registerPush(lang).catch((e) => console.warn('[push] register failed', e));
  }, [userId, lang]);

  useEffect(() => {
    if (!pushSupported()) return;
    // Приложение запустили нажатием на уведомление.
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      openFrom(pushDataOf(last));
      Notifications.clearLastNotificationResponse();
    }
    const sub = Notifications.addNotificationResponseReceivedListener((r) => openFrom(pushDataOf(r)));
    return () => sub.remove();
  }, []);

  return null;
}
