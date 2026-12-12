// Дополняет app.json тем, что зависит от аккаунтов. Пока значения не заданы, приложение собирается как раньше:
// без обновлений по воздуху и без push.
//   EAS_PROJECT_ID           — Project ID с expo.dev (GitHub → Variables). Включает обновления по воздуху и push-токены.
//   google-services.json     — файл Firebase в корне проекта (в CI создаётся из секрета GOOGLE_SERVICES_JSON). Включает push на Android.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const projectId = (process.env.EAS_PROJECT_ID || '').trim();
  const hasFirebase = fs.existsSync(path.join(__dirname, 'google-services.json'));

  const next = {
    ...config,
    // Обновление по воздуху ставится только на сборку с той же версией: при новых нативных модулях повышай "version" в app.json.
    runtimeVersion: { policy: 'appVersion' },
    extra: { ...(config.extra || {}), ...(projectId ? { eas: { projectId } } : {}) },
    android: { ...config.android, ...(hasFirebase ? { googleServicesFile: './google-services.json' } : {}) },
  };

  if (/^[0-9a-f-]{36}$/i.test(projectId)) {
    next.updates = {
      url: `https://u.expo.dev/${projectId}`,
      // Скачивается при запуске, применяется при следующем запуске; ждём не дольше 3 секунд, чтобы не тормозить старт.
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 3000,
      requestHeaders: { 'expo-channel-name': 'production' },
    };
  } else {
    next.updates = { enabled: false };
  }

  return next;
};
