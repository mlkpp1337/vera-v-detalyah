# Push-уведомления и обновления по воздуху — настройка

Пока шаги не сделаны, приложение собирается и работает как раньше: без push и без обновлений по воздуху.
Push работает только на Android (на iPhone нужен платный Apple Developer). Обновления по воздуху работают на обоих.

## 1. Expo (обновления по воздуху + отправка push)

1. Открой https://expo.dev → **Sign up** (можно «Continue with GitHub»).
2. Слева **Projects** → **Create a project**. Display name: `Вера в деталях`, **Slug: `vera-v-detalyah`** (ровно так) → **Create**.
3. На странице проекта скопируй **Project ID** (вида `1a2b3c4d-....`).
4. GitHub → репозиторий → **Settings → Secrets and variables → Actions → вкладка Variables → New repository variable**:
   Name `EAS_PROJECT_ID`, Value — Project ID.
5. expo.dev → аватар справа вверху → **Account settings → Access tokens → Create token**, имя `github` → скопируй токен (показывается один раз).
6. GitHub → там же, **вкладка Secrets → New repository secret**: Name `EXPO_TOKEN`, Secret — токен.

## 2. Firebase (доставка push на Android)

1. Открой https://console.firebase.google.com → **Create a project** (или «Add project»).
   Можно выбрать уже существующий Google Cloud проект `vera-v-detalyah`. Google Analytics — выключить. **Create**.
2. На главной проекта нажми значок **Android** («Add app»).
   Android package name: **`com.veravdetalyah.app`** → **Register app** → **Download google-services.json** → дальше «Next / Continue to console» (SDK добавлять не нужно).
3. Открой скачанный `google-services.json` Блокнотом, выдели всё, скопируй.
   GitHub → **Secrets → New repository secret**: Name `GOOGLE_SERVICES_JSON`, Secret — весь текст файла.
   Сам файл в папку проекта класть не нужно.
4. Firebase → шестерёнка → **Project settings → вкладка Service accounts → Generate new private key → Generate key**.
   Скачается ещё один JSON — это **секретный** ключ, никому не отправляй и в проект не клади.
5. expo.dev → твой проект → **Credentials** (в меню проекта, раздел Configuration) → **Android** →
   добавь Application identifier `com.veravdetalyah.app` (если просит) → **FCM V1 service account key → Add a service account key** → загрузи файл из шага 4.
   После загрузки файл из «Загрузок» можно удалить.

## 3. Supabase (кто и когда получает уведомление)

1. **SQL Editor → New query** → вставь целиком `supabase/schema.sql` → **Run** (повторный запуск безопасен).
2. Придумай секрет — длинную случайную строку. Можно так (PowerShell):
   `-join ((48..57)+(97..122) | Get-Random -Count 40 | % {[char]$_})`
3. **Edge Functions → Secrets → Add new secret**: Name `PUSH_SECRET`, Value — эта строка → **Save**.
4. **Edge Functions → Deploy a new function → Via Editor**. Имя функции: **`push`**.
   Удали пример кода, вставь целиком `supabase/functions/push/index.ts` → **Deploy function**.
5. Открой функцию `push` → **Details** (или Settings) → выключи **Verify JWT / Enforce JWT verification** → **Save**.
   (Защиту даёт заголовок `x-push-secret`.)
6. **Database → Webhooks** (если просит — **Enable webhooks**) → **Create a new hook**:
   - Name: `push_messages`; Table: `messages`; Events: **Insert**;
   - Type of webhook: **Supabase Edge Functions**; Edge Function: `push`; Method: POST; Timeout: 5000;
   - HTTP Headers → **Add a new header**: `x-push-secret` = строка из шага 2 → **Create webhook**.
7. Ещё один hook: Name `push_friendships`; Table `friendships`; Events **Insert** и **Update**; остальное как в шаге 6.

## 4. Сборка

Залей код и запусти **Actions → Build IPA (unsigned) + APK → Run workflow**.
Эту версию (1.2.0) всем нужно поставить один раз. При первом входе Android спросит разрешение на уведомления — нажать «Разрешить».

## 5. Как потом выпускать обновления по воздуху

**Actions → Publish update (over the air) → Run workflow**, в поле «Что изменилось» — пара слов → **Run**.
Телефоны скачают обновление при следующем запуске приложения и применят его при запуске после этого.

Обновление по воздуху не подходит, если добавлен новый нативный модуль (новая библиотека с нативным кодом, виджеты, разрешения).
Тогда повышается `version` в `app.json` и делается обычная сборка — старые версии такое обновление просто не получат.

## Проверка

- Профиль → в самом низу видна версия; после обновления по воздуху рядом появляется код обновления.
- Push: на двух Android-телефонах войти в разные аккаунты, закрыть приложение на одном и написать ему с другого.
- Если push не пришёл: Supabase → Edge Functions → `push` → **Logs** (ответ 403 — не совпал `x-push-secret`; `{"sent":0}` — у получателя нет токена: не разрешил уведомления или сборка без `EAS_PROJECT_ID`/`GOOGLE_SERVICES_JSON`).
