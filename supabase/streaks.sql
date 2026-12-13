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
