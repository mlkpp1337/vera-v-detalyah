import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type FriendStatus = 'accepted' | 'incoming' | 'outgoing';

export type Friend = {
  friendshipId: number;
  userId: string;
  name: string | null;
  avatarUrl: string | null;
  friendCode: string | null;
  status: FriendStatus;
};

export type MessageKind = 'text' | 'verse' | 'thought';

export type Message = {
  id: number;
  sender: string;
  recipient: string;
  kind: MessageKind;
  body: string;
  ref: string | null;
  createdAt: string;
};

export type FoundUser = { id: string; name: string | null; avatarUrl: string | null; friendCode: string };

export const MESSAGE_MAX = 4000;

function client() {
  if (!supabase) throw new Error('not configured');
  return supabase;
}

async function myId(): Promise<string> {
  const { data } = await client().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('not signed in');
  return id;
}

function toMessage(r: Record<string, unknown>): Message | null {
  if (typeof r.id !== 'number' || typeof r.sender !== 'string' || typeof r.recipient !== 'string' || typeof r.body !== 'string')
    return null;
  const kind = r.kind === 'verse' || r.kind === 'thought' ? r.kind : 'text';
  return {
    id: r.id,
    sender: r.sender,
    recipient: r.recipient,
    kind,
    body: r.body,
    ref: typeof r.ref === 'string' ? r.ref : null,
    createdAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
  };
}

export async function getMyFriendCode(): Promise<string | null> {
  const me = await myId();
  const { data, error } = await client().from('profiles').select('friend_code').eq('id', me).maybeSingle();
  if (error) throw error;
  return (data?.friend_code as string | undefined) ?? null;
}

/** Аватарки уже загруженных людей: чат и уведомления берут их отсюда без лишних запросов. */
const avatarCache = new Map<string, string | null>();

export async function profileAvatar(userId: string): Promise<string | null> {
  if (avatarCache.has(userId)) return avatarCache.get(userId) ?? null;
  const { data } = await client().from('profiles').select('avatar_url').eq('id', userId).maybeSingle();
  const url = (data?.avatar_url as string | null | undefined) ?? null;
  avatarCache.set(userId, url);
  return url;
}

export async function listFriends(): Promise<Friend[]> {
  const me = await myId();
  const { data, error } = await client()
    .from('friendships')
    .select('id, requester, addressee, status')
    .or(`requester.eq.${me},addressee.eq.${me}`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as { id: number; requester: string; addressee: string; status: string }[];
  const otherIds = rows.map((r) => (r.requester === me ? r.addressee : r.requester));
  const names = new Map<string, { name: string | null; code: string | null; avatar: string | null }>();
  if (otherIds.length > 0) {
    const { data: profs, error: pErr } = await client().from('profiles').select('id, display_name, friend_code, avatar_url').in('id', otherIds);
    if (pErr) throw pErr;
    for (const p of (profs ?? []) as { id: string; display_name: string | null; friend_code: string | null; avatar_url: string | null }[]) {
      names.set(p.id, { name: p.display_name, code: p.friend_code, avatar: p.avatar_url });
      avatarCache.set(p.id, p.avatar_url);
    }
  }
  return rows.map((r) => {
    const other = r.requester === me ? r.addressee : r.requester;
    const status: FriendStatus = r.status === 'accepted' ? 'accepted' : r.requester === me ? 'outgoing' : 'incoming';
    return {
      friendshipId: r.id,
      userId: other,
      name: names.get(other)?.name ?? null,
      avatarUrl: names.get(other)?.avatar ?? null,
      friendCode: names.get(other)?.code ?? null,
      status,
    };
  });
}

export async function findUser(query: string): Promise<FoundUser | null> {
  const q = query.trim();
  if (q.length < 3) return null;
  const { data, error } = await client().rpc('find_user', { q });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as
    | { id?: string; display_name?: string | null; friend_code?: string; avatar_url?: string | null }
    | null;
  if (!row?.id || !row.friend_code) return null;
  return { id: row.id, name: row.display_name ?? null, avatarUrl: row.avatar_url ?? null, friendCode: row.friend_code };
}

/** 'exists' — заявка или дружба уже есть (уникальная пара в базе). */
export async function sendFriendRequest(userId: string): Promise<'sent' | 'exists'> {
  const { error } = await client().from('friendships').insert({ addressee: userId });
  if (error) {
    if (error.code === '23505') return 'exists';
    throw error;
  }
  return 'sent';
}

export async function acceptFriend(friendshipId: number): Promise<void> {
  const { error } = await client().from('friendships').update({ status: 'accepted' }).eq('id', friendshipId);
  if (error) throw error;
}

export async function removeFriendship(friendshipId: number): Promise<void> {
  const { error } = await client().from('friendships').delete().eq('id', friendshipId);
  if (error) throw error;
}

export async function listMessages(friendId: string, limit = 200): Promise<Message[]> {
  const me = await myId();
  const { data, error } = await client()
    .from('messages')
    .select('id, sender, recipient, kind, body, ref, created_at')
    .or(`and(sender.eq.${me},recipient.eq.${friendId}),and(sender.eq.${friendId},recipient.eq.${me})`)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map(toMessage).filter((m): m is Message => m !== null);
}

/** Последнее сообщение с каждым собеседником — для списка друзей. */
export async function lastMessages(): Promise<Map<string, Message>> {
  const me = await myId();
  const { data, error } = await client()
    .from('messages')
    .select('id, sender, recipient, kind, body, ref, created_at')
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;
  const out = new Map<string, Message>();
  for (const r of (data ?? []) as Record<string, unknown>[]) {
    const m = toMessage(r);
    if (!m) continue;
    const other = m.sender === me ? m.recipient : m.sender;
    if (!out.has(other)) out.set(other, m);
  }
  return out;
}

export async function sendMessage(friendId: string, kind: MessageKind, body: string, ref: string | null): Promise<Message> {
  const text = body.trim().slice(0, MESSAGE_MAX);
  if (!text) throw new Error('empty message');
  const { data, error } = await client()
    .from('messages')
    .insert({ recipient: friendId, kind, body: text, ref: ref?.trim().slice(0, 200) || null })
    .select('id, sender, recipient, kind, body, ref, created_at')
    .single();
  if (error) throw error;
  const m = toMessage(data as Record<string, unknown>);
  if (!m) throw new Error('bad message row');
  return m;
}

/** Отметить прочитанными все сообщения от друга. */
export async function markRead(friendId: string): Promise<void> {
  const { error } = await client().rpc('mark_read', { friend: friendId });
  if (error) throw error;
}

/** Непрочитанные по собеседникам. */
export async function unreadCounts(): Promise<Map<string, number>> {
  const { data, error } = await client().rpc('unread_counts');
  if (error) throw error;
  const out = new Map<string, number>();
  for (const r of (data ?? []) as { sender?: string; n?: number }[]) {
    if (typeof r.sender === 'string' && typeof r.n === 'number' && r.n > 0) out.set(r.sender, r.n);
  }
  return out;
}

/** Сколько заявок в друзья ждут моего ответа. */
export async function incomingRequestCount(): Promise<number> {
  const me = await myId();
  const { count, error } = await client()
    .from('friendships')
    .select('id', { count: 'exact', head: true })
    .eq('addressee', me)
    .eq('status', 'pending');
  if (error) throw error;
  return count ?? 0;
}

export type InboxHandlers = {
  onMessage: (m: Message) => void;
  /** Новая заявка мне, или мою заявку приняли. */
  onFriendship: (kind: 'request' | 'accepted', otherUserId: string) => void;
  /** Подключение установлено — можно догрузить пропущенное. */
  onConnected?: () => void;
};

/** Одна подписка Realtime на всё приложение: входящие сообщения и изменения дружбы. Возвращает функцию отписки. */
export function subscribeInbox(myUserId: string, h: InboxHandlers): () => void {
  if (!supabase) return () => undefined;
  const c = supabase;
  const channel: RealtimeChannel = c
    .channel(`inbox-${myUserId}-${Math.random().toString(36).slice(2)}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient=eq.${myUserId}` },
      (payload) => {
        const m = toMessage(payload.new as Record<string, unknown>);
        if (m) h.onMessage(m);
      },
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'friendships', filter: `addressee=eq.${myUserId}` },
      (payload) => {
        const r = payload.new as { requester?: unknown };
        if (typeof r.requester === 'string') h.onFriendship('request', r.requester);
      },
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'friendships', filter: `requester=eq.${myUserId}` },
      (payload) => {
        const r = payload.new as { addressee?: unknown; status?: unknown };
        if (r.status === 'accepted' && typeof r.addressee === 'string') h.onFriendship('accepted', r.addressee);
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') h.onConnected?.();
    });
  return () => {
    c.removeChannel(channel).catch(() => undefined);
  };
}

/** Имена людей, с которыми есть заявка или дружба (для всплывающих уведомлений). */
export async function profileName(userId: string): Promise<string | null> {
  const { data } = await client().from('profiles').select('display_name').eq('id', userId).maybeSingle();
  return (data?.display_name as string | undefined) ?? null;
}