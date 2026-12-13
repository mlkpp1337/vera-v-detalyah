import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { supabase } from './supabase';

export const NAME_MIN = 2;
export const NAME_MAX = 30;

export async function updateDisplayName(userId: string, name: string): Promise<void> {
  if (!supabase) throw new Error('not configured');
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.length < NAME_MIN || clean.length > NAME_MAX) throw new Error('bad name');
  const { error } = await supabase.from('profiles').update({ display_name: clean }).eq('id', userId);
  if (error) throw error;
}

export async function changePassword(password: string): Promise<void> {
  if (!supabase) throw new Error('not configured');
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

/** Выбор квадратного фото из галереи и загрузка в хранилище avatars/<id>/. null: пользователь отменил выбор. */
export async function pickAndUploadAvatar(userId: string, previousUrl: string | null): Promise<string | null> {
  if (!supabase) throw new Error('not configured');
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  const bytes = await new File(asset.uri).bytes();
  const type = asset.mimeType && asset.mimeType.startsWith('image/') ? asset.mimeType : 'image/jpeg';
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : type === 'image/heic' ? 'heic' : 'jpg';
  // Новое имя каждый раз, чтобы не показывалась закэшированная старая картинка.
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('avatars').upload(path, bytes, { contentType: type, upsert: true });
  if (error) throw error;
  const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  const { error: upErr } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', userId);
  if (upErr) throw upErr;
  const marker = '/avatars/';
  if (previousUrl && previousUrl.includes(marker)) {
    const old = previousUrl.slice(previousUrl.indexOf(marker) + marker.length);
    if (old.startsWith(`${userId}/`)) supabase.storage.from('avatars').remove([old]).catch(() => undefined);
  }
  return url;
}

export async function removeAvatar(userId: string): Promise<void> {
  if (!supabase) throw new Error('not configured');
  const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', userId);
  if (error) throw error;
}
