// Supabase Edge Function «push»: вызывается вебхуками базы (Database → Webhooks) на новые сообщения и заявки в друзья
// и отправляет уведомления через Expo Push. Код вставляется в Dashboard → Edge Functions целиком.
//
// Секреты функции (Edge Functions → Secrets):
//   PUSH_SECRET — любая длинная случайная строка; тот же текст ставится в заголовок x-push-secret у вебхуков.
// SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY Supabase подставляет сам.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
// Старый ключ service_role подставляется сам; в проектах с новыми ключами можно задать секрет SERVICE_KEY = sb_secret_…
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SERVICE_KEY') || '';
const PUSH_SECRET = Deno.env.get('PUSH_SECRET') ?? '';
const CHANNEL = 'messages'; // = PUSH_CHANNEL в src/services/push.ts

type Lang = 'ru' | 'en' | 'kk';

const TEXT: Record<Lang, { someone: string; verse: string; thought: string; request: string; accepted: string; acceptedTitle: string; requestTitle: string }> = {
  ru: {
    someone: 'Друг',
    verse: 'Стих',
    thought: 'Мысль',
    requestTitle: 'Заявка в друзья',
    request: '{name} хочет добавить тебя в друзья',
    acceptedTitle: 'Теперь вы друзья',
    accepted: '{name} принял(а) твою заявку — можно написать',
  },
  en: {
    someone: 'Friend',
    verse: 'Verse',
    thought: 'Thought',
    requestTitle: 'Friend request',
    request: '{name} wants to add you as a friend',
    acceptedTitle: 'You are now friends',
    accepted: '{name} accepted your request — say hello',
  },
  kk: {
    someone: 'Дос',
    verse: 'Аят',
    thought: 'Ой',
    requestTitle: 'Достыққа өтінім',
    request: '{name} сені досқа қосқысы келеді',
    acceptedTitle: 'Енді сендер доссыңдар',
    accepted: '{name} өтініміңді қабылдады — жаза аласың',
  },
};

async function rest(path: string, init: RequestInit = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    // Новые ключи sb_secret_… передаются только в apikey; старый JWT — ещё и в Authorization.
    headers: {
      apikey: SERVICE_KEY,
      ...(SERVICE_KEY.startsWith('sb_') ? {} : { Authorization: `Bearer ${SERVICE_KEY}` }),
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`rest ${path}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

const isUuid = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f-]{36}$/i.test(s);

async function displayName(userId: string): Promise<string | null> {
  const rows = (await rest(`profiles?id=eq.${userId}&select=display_name`)) as { display_name: string | null }[];
  return rows[0]?.display_name?.trim() || null;
}

type Push = { userId: string; build: (t: (typeof TEXT)[Lang]) => { title: string; body: string }; data: Record<string, string> };

async function send(p: Push) {
  const tokens = (await rest(`push_tokens?user_id=eq.${p.userId}&select=token,lang`)) as { token: string; lang: Lang }[];
  if (tokens.length === 0) return { sent: 0 };
  const messages = tokens.slice(0, 20).map((t) => {
    const { title, body } = p.build(TEXT[t.lang] ?? TEXT.ru);
    return { to: t.token, title, body: body.slice(0, 180), data: p.data, sound: 'default', priority: 'high', channelId: CHANNEL };
  });
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(messages),
  });
  const json = (await res.json().catch(() => ({}))) as { data?: { status: string; details?: { error?: string } }[] };
  // Приложение удалили или вышли из аккаунта — токен больше не нужен.
  const dead = (json.data ?? [])
    .map((r, i) => (r.status === 'error' && r.details?.error === 'DeviceNotRegistered' ? messages[i].to : null))
    .filter((x): x is string => x !== null);
  for (const token of dead) await rest(`push_tokens?token=eq.${encodeURIComponent(token)}`, { method: 'DELETE' });
  return { sent: messages.length, removed: dead.length, status: res.status };
}

Deno.serve(async (req) => {
  if (!PUSH_SECRET || req.headers.get('x-push-secret') !== PUSH_SECRET) return new Response('forbidden', { status: 403 });
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('No service key: add secret SERVICE_KEY (Project Settings → API Keys → secret key)');
    return new Response('no service key', { status: 500 });
  }
  let payload: { type?: string; table?: string; record?: Record<string, unknown>; old_record?: Record<string, unknown> | null };
  try {
    payload = await req.json();
  } catch {
    return new Response('bad json', { status: 400 });
  }
  const r = payload.record ?? {};
  try {
    let result: unknown = { skipped: true };
    if (payload.table === 'messages' && payload.type === 'INSERT' && isUuid(r.sender) && isUuid(r.recipient)) {
      const name = await displayName(r.sender);
      const kind = r.kind;
      const body = String(r.body ?? '');
      const ref = typeof r.ref === 'string' ? r.ref : '';
      result = await send({
        userId: r.recipient,
        build: (t) => ({
          title: name ?? t.someone,
          body: kind === 'verse' ? `📖 ${ref || t.verse}` : kind === 'thought' ? `💡 ${body}` : body,
        }),
        data: { type: 'message', userId: r.sender, name: name ?? '' },
      });
    } else if (payload.table === 'friendships' && isUuid(r.requester) && isUuid(r.addressee)) {
      if (payload.type === 'INSERT' && r.status === 'pending') {
        const name = await displayName(r.requester);
        result = await send({
          userId: r.addressee,
          build: (t) => ({ title: t.requestTitle, body: t.request.replace('{name}', name ?? t.someone) }),
          data: { type: 'request', userId: r.requester, name: name ?? '' },
        });
      } else if (payload.type === 'UPDATE' && r.status === 'accepted' && payload.old_record?.status !== 'accepted') {
        const name = await displayName(r.addressee);
        result = await send({
          userId: r.requester,
          build: (t) => ({ title: t.acceptedTitle, body: t.accepted.replace('{name}', name ?? t.someone) }),
          data: { type: 'accepted', userId: r.addressee, name: name ?? '' },
        });
      }
    }
    return Response.json(result);
  } catch (e) {
    console.error(e);
    return new Response(String(e), { status: 500 });
  }
});
