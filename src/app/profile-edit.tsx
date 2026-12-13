import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../components/Text';
import { NightSky } from '../components/NightSky';
import { Toast } from '../components/Toast';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../context/Auth';
import { useSettings, useThemedStyles } from '../context/Settings';
import { changePassword, NAME_MAX, NAME_MIN, pickAndUploadAvatar, removeAvatar, updateDisplayName } from '../services/profileService';
import { radius, type Theme } from '../theme/colors';

const PASSWORD_MIN = 6;

/** Редактирование профиля: фото, никнейм и пароль. Почта только для просмотра. */
export default function ProfileEditScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.displayName ?? '');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState<'photo' | 'name' | 'password' | null>(null);
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!profile) router.back();
  }, [profile]);

  if (!profile) return null;

  const fail = (message = t('edit.fail')) => setToast({ title: t('edit.title'), message });
  // Текст ошибки сервера показываем рядом с общим сообщением: по нему видно, что не так в Supabase.
  const failWith = (e: unknown) => {
    const m = e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : '';
    fail(m ? `${t('edit.fail')}\n${m}` : undefined);
  };
  const ok = (message: string) => setToast({ title: t('edit.title'), message });

  const choosePhoto = async () => {
    if (busy) return;
    setBusy('photo');
    try {
      const url = await pickAndUploadAvatar(profile.id, profile.avatarUrl);
      if (url) {
        await refreshProfile();
        ok(t('edit.saved'));
      }
    } catch (e) {
      console.warn('[profile] avatar', e);
      failWith(e);
    } finally {
      setBusy(null);
    }
  };

  const dropPhoto = async () => {
    if (busy) return;
    setBusy('photo');
    try {
      await removeAvatar(profile.id);
      await refreshProfile();
    } catch (e) {
      failWith(e);
    } finally {
      setBusy(null);
    }
  };

  const saveName = async () => {
    const clean = name.trim();
    if (clean.length < NAME_MIN || clean.length > NAME_MAX) return fail(t('edit.nameBad'));
    setBusy('name');
    try {
      await updateDisplayName(profile.id, clean);
      await refreshProfile();
      ok(t('edit.saved'));
    } catch (e) {
      failWith(e);
    } finally {
      setBusy(null);
    }
  };

  const savePassword = async () => {
    if (password.length < PASSWORD_MIN) return fail(t('edit.passwordShort'));
    if (password !== password2) return fail(t('edit.passwordMismatch'));
    setBusy('password');
    try {
      await changePassword(password);
      setPassword('');
      setPassword2('');
      ok(t('edit.passwordDone'));
    } catch (e) {
      fail(e instanceof Error && e.message ? e.message : t('edit.fail'));
    } finally {
      setBusy(null);
    }
  };

  const nameChanged = name.trim() !== (profile.displayName ?? '') && name.trim().length > 0;

  return (
    <View style={s.root}>
      <NightSky variant="graphite" glowY={0.2} />
      <ScreenHeader />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 48 }} keyboardShouldPersistTaps="handled">
          <Text style={s.h1}>{t('edit.title')}</Text>

          <View style={[s.card, { alignItems: 'center' }]}>
            <Pressable onPress={choosePhoto} style={s.avatar}>
              {busy === 'photo' ? (
                <ActivityIndicator color={theme_.accent} />
              ) : profile.avatarUrl ? (
                <Image source={{ uri: profile.avatarUrl }} style={s.avatarImg} />
              ) : (
                <Ionicons name="person" size={44} color={theme_.accent} />
              )}
            </Pressable>
            <Pressable onPress={choosePhoto} style={s.linkBtn}>
              <Ionicons name="camera-outline" size={16} color={theme_.accent} />
              <Text style={s.linkText}>{t('edit.photo')}</Text>
            </Pressable>
            {profile.avatarUrl ? (
              <Pressable onPress={dropPhoto} style={s.linkBtn}>
                <Text style={s.mutedLink}>{t('edit.removePhoto')}</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={s.card}>
            <Text style={s.label}>{t('edit.name')}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={s.input}
              maxLength={NAME_MAX}
              autoCapitalize="none"
              autoCorrect={false}
              placeholderTextColor={theme_.textMuted}
            />
            <Pressable
              onPress={saveName}
              disabled={!nameChanged || busy !== null}
              style={[s.primary, (!nameChanged || busy !== null) && { opacity: 0.45 }]}
            >
              {busy === 'name' ? <ActivityIndicator color={theme_.onAccent} /> : <Text style={s.primaryText}>{t('edit.save')}</Text>}
            </Pressable>

            <Text style={[s.label, { marginTop: 18 }]}>{t('edit.email')}</Text>
            <View style={[s.input, s.readonly]}>
              <Text style={s.readonlyText} numberOfLines={1}>{profile.email ?? ''}</Text>
              <Ionicons name="lock-closed-outline" size={16} color={theme_.textMuted} />
            </View>
            <Text style={s.note}>{t('edit.emailNote')}</Text>
          </View>

          <View style={s.card}>
            <Text style={s.label}>{t('edit.changePassword')}</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={t('edit.password')}
              placeholderTextColor={theme_.textMuted}
              style={s.input}
              secureTextEntry
              autoCapitalize="none"
              textContentType="newPassword"
            />
            <TextInput
              value={password2}
              onChangeText={setPassword2}
              placeholder={t('edit.password2')}
              placeholderTextColor={theme_.textMuted}
              style={[s.input, { marginTop: 10 }]}
              secureTextEntry
              autoCapitalize="none"
              textContentType="newPassword"
            />
            <Pressable
              onPress={savePassword}
              disabled={!password || busy !== null}
              style={[s.primary, (!password || busy !== null) && { opacity: 0.45 }]}
            >
              {busy === 'password' ? (
                <ActivityIndicator color={theme_.onAccent} />
              ) : (
                <Text style={s.primaryText}>{t('edit.changePassword')}</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Toast visible={toast !== null} title={toast?.title ?? ''} message={toast?.message ?? ''} onHide={hideToast} />
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  h1: { color: t.text, fontSize: 28, fontWeight: '800' as const, marginTop: 8, marginBottom: 14 },
  card: {
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 16,
    marginBottom: 14,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1,
    borderColor: t.accentBorder,
    backgroundColor: t.accentSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
  },
  avatarImg: { width: 96, height: 96 },
  linkBtn: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, marginTop: 10 },
  linkText: { color: t.accent, fontSize: 15, fontWeight: '700' as const },
  mutedLink: { color: t.textMuted, fontSize: 13 },
  label: { color: t.textSecondary, fontSize: 14, fontWeight: '700' as const, marginBottom: 8 },
  input: {
    minHeight: 46,
    color: t.text,
    fontSize: 15,
    backgroundColor: t.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  readonly: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, opacity: 0.75 },
  readonlyText: { flex: 1, color: t.textSecondary, fontSize: 15 },
  note: { color: t.textMuted, fontSize: 12, marginTop: 6 },
  primary: {
    marginTop: 12,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primaryText: { color: t.onAccent, fontSize: 15, fontWeight: '800' as const },
});
