# Вера в деталях

Христианское приложение: разборы сложных вопросов о вере, полная Библия в нескольких переводах, серия дней со звёздами и виджетом, аккаунты и панель администратора.
Expo SDK 58 + Expo Router + TypeScript + Supabase.

## Что внутри

- **Вопросы** — разборы на русском и английском (казахские добавляются через админку), поиск, категории, закладки.
- **Библия** — встроены без интернета: Синодальный перевод 1876 (полный, 78 книг, включая неканонические) и King James Version. Другие переводы со свободной лицензией (WEB, Basic English, ASV, YLT, переводы на других языках) скачиваются в приложении из каталога getBible.
- **Профиль** — серия дней (звезда = 5 минут в приложении подряд), поделиться результатом, язык (RU / EN / KK), тема (Звёздное небо, Серая, Чёрная, Светлая), перевод Библии.
- **Виджет** на главный экран (Android и iOS) — дни подряд и звёзды за неделю.
- **Аккаунты** — email + пароль, вход через Google (кнопка видна, только когда Google включён в Supabase).
- **Друзья и чат** — добавление по коду друга или email, заявки, переписка в реальном времени, сообщения-«мысли» и отправка стихов из Библии. После обновления выполни `supabase/schema.sql` ещё раз.
- **Админ** — идеи вопросов от людей, создание/редактирование/удаление разборов с выбором фона-сцены, подстановкой стиха из Библии и предпросмотром.

Язык приложения переключает и интерфейс, и разборы, и перевод Библии по умолчанию (RU → Синодальный, EN → KJV, KK → Синодальный, пока нет казахского перевода со свободной лицензией).

## 1. Supabase (сервер для аккаунтов, админки и облачных разборов)

1. Зарегистрируйся на https://supabase.com → **New project**.
2. **SQL Editor → New query** → вставь весь `supabase/schema.sql` → **Run**.
3. **Project Settings → API**: скопируй `Project URL` и `anon public` ключ.
4. Для локального запуска: скопируй `.env.example` в `.env` и вставь значения.
5. Для сборки на GitHub: репозиторий → **Settings → Secrets and variables → Actions → Variables → New repository variable**:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `EXPO_PUBLIC_TIKTOK_URL` (ссылка на канал)
6. **Authentication → URL Configuration → Redirect URLs** добавь:
   - `veravdetalyah://auth-callback` (собранное приложение)
   - `exp://**` (Expo Go при разработке)

### Сделать себя администратором

Зарегистрируйся в приложении, затем в SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'твой@email';
```

Перезайди в аккаунт — появится вкладка **Админ**.

### Вход через Google

1. https://console.cloud.google.com → создай проект → **APIs & Services → OAuth consent screen** (External, заполни название).
2. **Credentials → Create credentials → OAuth client ID → Web application**.
   В **Authorized redirect URIs** вставь адрес из Supabase: **Authentication → Providers → Google** (вида `https://<проект>.supabase.co/auth/v1/callback`).
3. Скопируй Client ID и Client Secret в Supabase → **Authentication → Providers → Google** → Enable → Save.

## 2. Запуск при разработке

```powershell
npm install
npx expo start
```

В Expo Go работает всё, кроме виджетов (им нужна собранная версия).

## 3. Сборка IPA и APK

Через GitHub Actions: вкладка **Actions → Build IPA (unsigned) + APK → Run workflow**, затем скачать артефакты.
IPA ставится через Sideloadly со своим Apple ID.

## Виджет

- Android: долгое нажатие на рабочем столе → Виджеты → «Вера в деталях — серия».
- iOS: долгое нажатие на экране «Домой» → «+» → «Вера в деталях».

Данные виджету передаются через App Group `group.com.veravdetalyah.app`.

## Структура

```
index.ts                     вход: expo-router + обработчик Android-виджета
src/app/                     экраны (Expo Router)
  (tabs)/index|bible|saved|profile|admin.tsx
  question/[id].tsx  bible/[book].tsx  bible/read.tsx  bible/translations.tsx
  about.tsx  auth.tsx  auth-callback.tsx  admin/editor.tsx
src/context/                 Settings (язык/тема), Auth, Streak, AppData
src/bible/                   загрузка, скачивание, поиск стихов
src/services/                Supabase, разборы, предложения, админ, логика серии
src/widgets/                 Android-виджет и мост к iOS-виджету
src/i18n/strings.ts          тексты интерфейса RU / EN / KK
src/data/                    встроенные разборы RU и EN
targets/widget/              iOS-виджет (SwiftUI)
assets/bible/*.bjson         встроенные переводы (собираются scripts/build_bible.py)
supabase/schema.sql          таблицы, роли, политики доступа
```

## Обновить встроенные переводы

```powershell
curl.exe -L -o bible-src\gb_synodal.json https://api.getbible.net/v2/synodal.json
curl.exe -L -o bible-src\gb_kjv.json https://api.getbible.net/v2/kjv.json
python scripts\build_bible.py bible-src assets\bible synodal kjv
```

## Проверки

```powershell
npx tsc --noEmit
npx expo-doctor
```
