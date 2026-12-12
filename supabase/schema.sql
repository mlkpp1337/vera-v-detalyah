-- Выполни в Supabase: SQL Editor → New query → Run.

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

create table if not exists public.suggestions (
  id bigint generated always as identity primary key,
  text text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.questions enable row level security;
alter table public.suggestions enable row level security;

-- Все читают вопросы; пишет только админ через панель Supabase.
drop policy if exists "questions are public" on public.questions;
create policy "questions are public" on public.questions for select using (true);

-- Все могут предлагать вопросы, но не читать чужие предложения.
drop policy if exists "anyone can suggest" on public.suggestions;
create policy "anyone can suggest" on public.suggestions for insert with check (true);
