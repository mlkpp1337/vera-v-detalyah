-- Исправление «infinite recursion detected in policy for relation profiles» при сохранении профиля.
-- Проверка роли в правиле обновления читала саму таблицу profiles. Она не нужна: менять через API
-- разрешено только столбцы display_name и avatar_url (grant ниже), роль пользователь изменить не может.
drop policy if exists "update own name" on public.profiles;
create policy "update own name" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

revoke update on public.profiles from anon, authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;
grant select (avatar_url) on public.profiles to authenticated;
