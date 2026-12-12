import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './Auth';
import {
  incomingRequestCount,
  markRead as markReadRemote,
  profileName,
  subscribeInbox,
  unreadCounts,
  type Message,
} from '../services/socialService';

export type Banner =
  | { id: number; type: 'message'; userId: string; name: string | null; message: Message }
  | { id: number; type: 'request' | 'accepted'; userId: string; name: string | null };

type Listener = (m: Message) => void;
type BannerInput = Banner extends unknown ? (Banner extends infer B ? (B extends Banner ? Omit<B, 'id'> : never) : never) : never;

type InboxValue = {
  /** Непрочитанные по собеседникам. */
  unread: Map<string, number>;
  /** Непрочитанные сообщения + заявки, ждущие ответа: число на вкладке «Друзья». */
  badge: number;
  incomingRequests: number;
  /** Растёт при каждом изменении дружбы — экран друзей перезагружает список. */
  friendsVersion: number;
  banner: Banner | null;
  dismissBanner: () => void;
  /** Открытый сейчас чат: его сообщения не считаются непрочитанными и не всплывают. */
  setActiveChat: (userId: string | null) => void;
  markRead: (userId: string) => void;
  /** Подписка экранов на входящие сообщения (список друзей, открытый чат). */
  addListener: (l: Listener) => () => void;
  refresh: () => void;
};

const Ctx = createContext<InboxValue | null>(null);

/**
 * Одно подключение Realtime на приложение, пока человек вошёл и приложение на экране.
 * В фоне подключение закрывается; при возврате счётчики догружаются с сервера.
 */
export function InboxProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const me = profile?.id ?? null;
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [unread, setUnread] = useState<Map<string, number>>(new Map());
  const [incomingRequests, setIncomingRequests] = useState(0);
  const [friendsVersion, setFriendsVersion] = useState(0);
  const [banner, setBanner] = useState<Banner | null>(null);
  const activeChat = useRef<string | null>(null);
  const listeners = useRef(new Set<Listener>());
  const names = useRef(new Map<string, string | null>());
  const bannerSeq = useRef(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setForeground(s === 'active'));
    return () => sub.remove();
  }, []);

  const refresh = useCallback(() => {
    if (!me) return;
    unreadCounts()
      .then((m) => {
        if (activeChat.current) m.delete(activeChat.current);
        setUnread(m);
      })
      .catch(() => undefined);
    incomingRequestCount()
      .then(setIncomingRequests)
      .catch(() => undefined);
  }, [me]);

  const nameOf = useCallback(async (userId: string) => {
    if (names.current.has(userId)) return names.current.get(userId) ?? null;
    const n = await profileName(userId).catch(() => null);
    names.current.set(userId, n);
    return n;
  }, []);

  const show = useCallback((b: BannerInput) => {
    bannerSeq.current += 1;
    setBanner({ ...b, id: bannerSeq.current } as Banner);
  }, []);

  useEffect(() => {
    if (!me) {
      setUnread(new Map());
      setIncomingRequests(0);
      setBanner(null);
      names.current.clear();
      return;
    }
    if (!foreground) return;
    return subscribeInbox(me, {
      onConnected: refresh,
      onMessage: (m) => {
        listeners.current.forEach((l) => l(m));
        if (activeChat.current === m.sender) return;
        setUnread((prev) => new Map(prev).set(m.sender, (prev.get(m.sender) ?? 0) + 1));
        nameOf(m.sender).then((name) => show({ type: 'message', userId: m.sender, name, message: m }));
      },
      onFriendship: (kind, userId) => {
        setFriendsVersion((v) => v + 1);
        if (kind === 'request') setIncomingRequests((n) => n + 1);
        names.current.delete(userId);
        nameOf(userId).then((name) => show({ type: kind, userId, name }));
      },
    });
  }, [me, foreground, refresh, nameOf, show]);

  const markRead = useCallback((userId: string) => {
    setUnread((prev) => {
      if (!prev.has(userId)) return prev;
      const next = new Map(prev);
      next.delete(userId);
      return next;
    });
    markReadRemote(userId).catch(() => undefined);
  }, []);

  const setActiveChat = useCallback((userId: string | null) => {
    activeChat.current = userId;
  }, []);

  const addListener = useCallback((l: Listener) => {
    listeners.current.add(l);
    return () => {
      listeners.current.delete(l);
    };
  }, []);

  const dismissBanner = useCallback(() => setBanner(null), []);

  // Заявки, принятые/отклонённые с этого устройства, тоже меняют счётчик.
  useEffect(() => {
    if (me && foreground) refresh();
  }, [me, foreground, friendsVersion, refresh]);

  const value = useMemo<InboxValue>(() => {
    let total = incomingRequests;
    unread.forEach((n) => (total += n));
    return {
      unread,
      badge: total,
      incomingRequests,
      friendsVersion,
      banner,
      dismissBanner,
      setActiveChat,
      markRead,
      addListener,
      refresh,
    };
  }, [unread, incomingRequests, friendsVersion, banner, dismissBanner, setActiveChat, markRead, addListener, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInbox(): InboxValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useInbox must be used inside InboxProvider');
  return v;
}

/** «99+» для значка на вкладке. */
export function badgeText(n: number): string | undefined {
  if (n <= 0) return undefined;
  return n > 99 ? '99+' : String(n);
}
