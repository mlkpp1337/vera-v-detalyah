import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

const dir = () => new Directory(Paths.document, 'wallpaper');

/**
 * Открывает галерею и копирует выбранное фото в документы приложения
 * (ссылка из галереи/кэша может пропасть после перезапуска). null — пользователь отменил выбор.
 */
export async function pickWallpaper(previous: string | null): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
  if (res.canceled || !res.assets?.length) return null;
  const src = new File(res.assets[0].uri);
  const d = dir();
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  const ext = (src.extension || '.jpg').toLowerCase();
  // Новое имя каждый раз: иначе Image покажет закэшированную старую картинку.
  const dest = new File(d, `bg-${Date.now()}${ext}`);
  src.copy(dest);
  removeWallpaper(previous);
  return dest.uri;
}

export function removeWallpaper(uri: string | null): void {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists && f.uri.startsWith(dir().uri)) f.delete();
  } catch {
    // файл уже удалён — не важно
  }
}
