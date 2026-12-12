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
  with check (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()));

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

-- ─── Доступ к таблицам через API ──────────────────────────────────────────────
-- Нужен, если при создании проекта выключено «Grant API access to new tables automatically».
-- Что именно можно делать, всё равно решают политики RLS выше.
grant usage on schema public to anon, authenticated;
grant select on public.questions to anon, authenticated;
grant insert, update, delete on public.questions to authenticated;
grant insert on public.suggestions to anon, authenticated;
grant select, delete on public.suggestions to authenticated;
grant select, update on public.profiles to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ─── Назначить себя администратором ────────────────────────────────────────────
-- 1) Зарегистрируйся в приложении. 2) Подставь свой email и выполни:
-- update public.profiles set role = 'admin' where email = 'твой@email';
