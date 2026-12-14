// Значения берутся из .env (префикс EXPO_PUBLIC_ обязателен, чтобы Expo встроил их в бандл).
export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  tiktokChannelUrl: process.env.EXPO_PUBLIC_TIKTOK_URL ?? '',
  /** Ключ Bible Brain (https://4.dbt.io/api_key/request) для аудио Библии. Пусто — кнопки аудио нет. */
  bibleBrainKey: (process.env.EXPO_PUBLIC_BIBLE_BRAIN_KEY ?? '').trim(),
};

export const isSupabaseConfigured = config.supabaseUrl.startsWith('https://') && config.supabaseAnonKey.length > 0;
