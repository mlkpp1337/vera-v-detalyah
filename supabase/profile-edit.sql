-- Редактирование профиля: аватар и никнейм. Выполни в Supabase: SQL Editor, New query, Run. Можно запускать повторно.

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

-- Права по столбцам: без этого приложение не может прочитать и сохранить аватар (permission denied).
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
