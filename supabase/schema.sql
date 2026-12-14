-- Выполни целиком в Supabase: SQL Editor → New query → Run. Скрипт можно запускать повторно.

-- ─── Профили и роли ────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Профиль создаётся автоматически при регистрации (email или Google).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Профили для пользователей, зарегистрированных до появления триггера.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());

drop policy if exists "update own name" on public.profiles;
create policy "update own name" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid()); -- роль защищена правами на столбцы: менять можно только display_name и avatar_url

-- ─── Разборы ───────────────────────────────────────────────────────────────────
create table if not exists public.questions (
  id text primary key,
  title text not null,
  category text not null check (category in ('god-bible', 'sin', 'meaning', 'prayer')),
  read_minutes int not null default 2,
  summary text not null,
  scripture_text text not null,
  scripture_reference text not null,
  -- [{ "heading": "...", "paragraphs": ["..."], "scripture": { "text": "...", "reference": "..." } }]
  sections jsonb not null default '[]'::jsonb,
  tiktok_url text,
  created_at timestamptz not null default now()
);

alter table public.questions add column if not exists lang text not null default 'ru';
alter table public.questions add column if not exists scene text not null default 'warm';
alter table public.questions drop constraint if exists questions_lang_check;
alter table public.questions add constraint questions_lang_check check (lang in ('ru', 'en', 'kk'));
alter table public.questions drop constraint if exists questions_scene_check;
alter table public.questions add constraint questions_scene_check check (scene in ('night', 'warm', 'graphite'));
create index if not exists questions_lang_idx on public.questions (lang, created_at desc);

alter table public.questions enable row level security;

drop policy if exists "questions are public" on public.questions;
create policy "questions are public" on public.questions for select using (true);

drop policy if exists "admin writes questions" on public.questions;
create policy "admin writes questions" on public.questions for all using (public.is_admin()) with check (public.is_admin());

-- ─── Предложенные вопросы ──────────────────────────────────────────────────────
create table if not exists public.suggestions (
  id bigint generated always as identity primary key,
  text text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.suggestions add column if not exists lang text;
alter table public.suggestions add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.suggestions add column if not exists email text;

alter table public.suggestions enable row level security;

-- Предлагать может любой (и без аккаунта); подставить чужой user_id нельзя.
drop policy if exists "anyone can suggest" on public.suggestions;
create policy "anyone can suggest" on public.suggestions for insert
  with check (user_id is null or user_id = auth.uid());

drop policy if exists "admin reads suggestions" on public.suggestions;
create policy "admin reads suggestions" on public.suggestions for select using (public.is_admin());

drop policy if exists "admin deletes suggestions" on public.suggestions;
create policy "admin deletes suggestions" on public.suggestions for delete using (public.is_admin());

-- ─── Друзья ────────────────────────────────────────────────────────────────────
-- Код друга: 8 символов, у каждого свой. Заполняется и для уже существующих профилей.
alter table public.profiles add column if not exists friend_code text not null
  default upper(substr(md5(gen_random_uuid()::text), 1, 8));
create unique index if not exists profiles_friend_code_idx on public.profiles (friend_code);

create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester uuid not null default auth.uid() references auth.users (id) on delete cascade,
  addressee uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
-- Одна запись на пару, в какую бы сторону ни была заявка.
create unique index if not exists friendships_pair_idx
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

alter table public.friendships enable row level security;

drop policy if exists "see own friendships" on public.friendships;
create policy "see own friendships" on public.friendships for select
  using (auth.uid() in (requester, addressee));

drop policy if exists "send friend request" on public.friendships;
create policy "send friend request" on public.friendships for insert
  with check (requester = auth.uid() and status = 'pending');

drop policy if exists "accept friend request" on public.friendships;
create policy "accept friend request" on public.friendships for update
  using (addressee = auth.uid()) with check (addressee = auth.uid());

drop policy if exists "remove friendship" on public.friendships;
create policy "remove friendship" on public.friendships for delete
  using (auth.uid() in (requester, addressee));

create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.friendships
    where status = 'accepted'
      and least(requester, addressee) = least(a, b)
      and greatest(requester, addressee) = greatest(a, b)
  );
$$;

-- Поиск человека по коду друга или точному email. Список всех пользователей не отдаётся.
create or replace function public.find_user(q text)
returns table (id uuid, display_name text, friend_code text)
language sql
stable
security definer set search_path = public
as $$
  select p.id, p.display_name, p.friend_code
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and (p.friend_code = upper(trim(q)) or lower(p.email) = lower(trim(q)))
  limit 1;
$$;

-- Имя и код видны тем, с кем есть заявка или дружба.
drop policy if exists "read connected profiles" on public.profiles;
create policy "read connected profiles" on public.profiles for select using (
  exists (
    select 1 from public.friendships f
    where (f.requester = auth.uid() and f.addressee = profiles.id)
       or (f.addressee = auth.uid() and f.requester = profiles.id)
  )
);

-- ─── Сообщения ─────────────────────────────────────────────────────────────────
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  sender uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recipient uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'text' check (kind in ('text', 'verse', 'thought')),
  body text not null check (char_length(body) between 1 and 4000),
  ref text check (ref is null or char_length(ref) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists messages_pair_idx
  on public.messages (least(sender, recipient), greatest(sender, recipient), created_at desc);

alter table public.messages enable row level security;

drop policy if exists "read own messages" on public.messages;
create policy "read own messages" on public.messages for select
  using (auth.uid() in (sender, recipient));

drop policy if exists "write to friends" on public.messages;
create policy "write to friends" on public.messages for insert
  with check (sender = auth.uid() and public.are_friends(sender, recipient));

drop policy if exists "delete own messages" on public.messages;
create policy "delete own messages" on public.messages for delete
  using (sender = auth.uid());

-- Прочитано ли сообщение получателем (для счётчика на вкладке «Друзья»).
alter table public.messages add column if not exists read_at timestamptz;
create index if not exists messages_unread_idx on public.messages (recipient) where read_at is null;

-- Отметить прочитанными все сообщения от друга. Менять можно только read_at и только во входящих.
create or replace function public.mark_read(friend uuid)
returns integer
language sql
volatile
security definer set search_path = public
as $$
  with upd as (
    update public.messages set read_at = now()
    where recipient = auth.uid() and sender = friend and read_at is null
    returning 1
  )
  select count(*)::int from upd;
$$;

-- Сколько непрочитанных от каждого собеседника.
create or replace function public.unread_counts()
returns table (sender uuid, n integer)
language sql
stable
security definer set search_path = public
as $$
  select m.sender, count(*)::int
  from public.messages m
  where m.recipient = auth.uid() and m.read_at is null
  group by m.sender;
$$;

-- Новые сообщения и заявки в друзья приходят в приложение сразу (Supabase Realtime).
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['messages', 'friendships'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end;
$$;

-- ─── Push-уведомления ─────────────────────────────────────────────────────────
-- Токены Expo Push телефонов. Читает их только серверная функция push (ключом service_role), не приложение.
create table if not exists public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[.+\]$' and char_length(token) <= 200),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  platform text not null default 'android' check (platform in ('android', 'ios')),
  lang text not null default 'ru' check (lang in ('ru', 'en', 'kk')),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

-- Отвязать токен при выходе из аккаунта (только свой).
create or replace function public.unregister_push_token(p_token text)
returns void
language sql
volatile
security definer set search_path = public
as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;

-- Привязать токен к текущему пользователю (если на телефоне раньше был другой аккаунт — токен переходит).
create or replace function public.register_push_token(p_token text, p_platform text, p_lang text)
returns void
language sql
volatile
security definer set search_path = public
as $$
  insert into public.push_tokens (token, user_id, platform, lang, updated_at)
  select p_token, auth.uid(), p_platform, p_lang, now()
  where auth.uid() is not null
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, lang = excluded.lang, updated_at = now();
$$;

-- ─── Доступ к таблицам через API ──────────────────────────────────────────────
-- Нужен, если при создании проекта выключено «Grant API access to new tables automatically».
-- Что именно можно делать, всё равно решают политики RLS выше.
grant usage on schema public to anon, authenticated;
grant select on public.questions to anon, authenticated;
grant insert, update, delete on public.questions to authenticated;
grant insert on public.suggestions to anon, authenticated;
grant select, delete on public.suggestions to authenticated;
-- Email в профиле никому через API не отдаём: только эти колонки.
revoke select, update on public.profiles from anon, authenticated;
grant select (id, display_name, role, friend_code) on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant select, insert, delete on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant execute on function public.are_friends(uuid, uuid) to authenticated;
grant execute on function public.find_user(text) to authenticated;
grant execute on function public.mark_read(uuid) to authenticated;
grant execute on function public.unread_counts() to authenticated;
revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.unregister_push_token(text) to authenticated;
revoke execute on function public.register_push_token(text, text, text) from public, anon;
grant execute on function public.register_push_token(text, text, text) to authenticated;
grant usage on all sequences in schema public to anon, authenticated;

-- ─── Назначить себя администратором ────────────────────────────────────────────
-- 1) Зарегистрируйся в приложении. 2) Подставь свой email и выполни:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'твой@email');

-- ─── Серия звёзд в аккаунте ────────────────────────────────────────────────────
-- Дни со звездой хранятся на сервере, чтобы серия не пропадала при переустановке и обновлениях.
create table if not exists public.streaks (
  user_id uuid primary key references auth.users (id) on delete cascade,
  days text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.streaks enable row level security;

drop policy if exists "own streak read" on public.streaks;
create policy "own streak read" on public.streaks for select using (user_id = auth.uid());
drop policy if exists "own streak insert" on public.streaks;
create policy "own streak insert" on public.streaks for insert with check (user_id = auth.uid());
drop policy if exists "own streak update" on public.streaks;
create policy "own streak update" on public.streaks for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ─── Аватар и никнейм ─────────────────────────────────────────────────────────
alter table public.profiles add column if not exists avatar_url text;

-- Публичное хранилище аватаров: читать могут все, менять только свою папку (имя папки = id пользователя).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/heic', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars read" on storage.objects;
create policy "avatars read" on storage.objects for select using (bucket_id = 'avatars');

drop policy if exists "avatars insert own" on storage.objects;
create policy "avatars insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars update own" on storage.objects;
create policy "avatars update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars delete own" on storage.objects;
create policy "avatars delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

grant select (avatar_url) on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- Поиск друга возвращает и аватарку (тип результата изменился, поэтому функцию пересоздаём).
drop function if exists public.find_user(text);
create function public.find_user(q text)
returns table (id uuid, display_name text, friend_code text, avatar_url text)
language sql
stable
security definer set search_path = public
as $$
  select p.id, p.display_name, p.friend_code, p.avatar_url
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and (p.friend_code = upper(trim(q)) or lower(p.email) = lower(trim(q)))
  limit 1;
$$;
grant execute on function public.find_user(text) to authenticated;
