# Вера в деталях

Христианское приложение-библиотека с разборами сложных вопросов о вере. Expo SDK 58 + Expo Router + TypeScript.
Работает в Expo Go на iOS и Android, без Xcode и платного аккаунта Apple.

## Запуск на iPhone / Android с Windows

```powershell
cd C:\Users\axtra\Desktop\android-ios\vera-v-detalyah
npm install
npx expo start
```

1. Установи **Expo Go** из App Store / Google Play (версия Expo Go должна поддерживать SDK 58).
2. iPhone: отсканируй QR-код обычной камерой. Android: отсканируй QR в самом Expo Go.
3. Телефон и компьютер должны быть в одной Wi-Fi сети. Если не подключается: `npx expo start --tunnel`.

## Сборка APK для Android (облачная, бесплатный аккаунт Expo)

```powershell
npm install -g eas-cli
eas login
eas build:configure
```

В созданном `eas.json` добавь в `build.preview` строку `"android": { "buildType": "apk" }`, затем:

```powershell
eas build -p android --profile preview
```

По окончании EAS даст ссылку на `.apk`.

## Подключение Supabase (необязательно)

Без настроек приложение работает на встроенных разборах из `src/data/questions.ts`.

1. Создай проект на supabase.com, выполни `supabase/schema.sql` в SQL Editor.
2. Скопируй `.env.example` в `.env` и вставь URL и anon key (Project Settings → API).
3. Перезапусти `npx expo start -c`.

Порядок загрузки: Supabase → кэш последней загрузки (AsyncStorage) → встроенные данные.
Предложенные вопросы уходят в таблицу `suggestions`; без Supabase сохраняются на устройстве.

## Структура

```
src/
  app/                    маршруты Expo Router
    _layout.tsx           корневой Stack + приветственный экран
    (tabs)/_layout.tsx    нижний Tab Bar
    (tabs)/index.tsx      «Вопросы»: поиск, категории, карточки
    (tabs)/saved.tsx      «Сохранённое»
    (tabs)/about.tsx      «О проекте», духовная поддержка, предложить вопрос
    question/[id].tsx     детальный разбор
  components/             NightSky (фон из видео), HorizonLine, GlowFigure, Badge, ScriptureBlock, QuestionCard, Toast, IntroSplash
  context/AppData.tsx     вопросы + закладки (AsyncStorage)
  services/               supabase.ts, questionsService.ts, suggestionsService.ts
  data/questions.ts       5 стартовых разборов
  theme/colors.ts         дизайн-система и палитры фонов
  config.ts               переменные окружения
supabase/schema.sql       таблицы и RLS-политики
```

## Как добавить разбор или видео

Добавь объект в `LOCAL_QUESTIONS` (`src/data/questions.ts`). Чтобы появилась кнопка видео — заполни `tiktokUrl`.
Ссылка на канал — `EXPO_PUBLIC_TIKTOK_URL` в `.env`.

## Проверки

```powershell
npx tsc --noEmit
npx expo-doctor
```
