import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '../components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../components/NightSky';
import { ScreenHeader } from '../components/ScreenHeader';
import { GOOGLE_DISABLED, useAuth } from '../context/Auth';
import { useSettings, useThemedStyles } from '../context/Settings';
import { radius, type Theme } from '../theme/colors';

export default function AuthScreen() {
  const { t, theme_ } = useSettings();
  const s = useThemedStyles(makeStyles);
  const { available, googleEnabled, signIn, signUp, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const done = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  const submit = async () => {
    if (!email.includes('@') || password.length < 6) {
      setMessage({ text: t('auth.fillAll'), error: true });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        done();
      } else {
        const needsConfirm = await signUp(email, password, name);
        if (needsConfirm) setMessage({ text: t('auth.checkEmail'), error: false });
        else done();
      }
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : t('common.error'), error: true });
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await signInWithGoogle();
      done();
    } catch (e) {
      const text = e instanceof Error ? (e.message === GOOGLE_DISABLED ? t('auth.googleDisabled') : e.message) : t('common.error');
      setMessage({ text, error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.root}>
      <NightSky variant="night" glowY={0.2} />
      <ScreenHeader title={mode === 'login' ? t('auth.loginTitle') : t('auth.registerTitle')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 18 }} keyboardShouldPersistTaps="handled">
          {!available ? (
            <Text style={s.info}>{t('auth.notConfigured')}</Text>
          ) : (
            <View style={s.card}>
              {googleEnabled && (
                <>
                  <Pressable style={s.google} onPress={google} disabled={busy}>
                    <Ionicons name="logo-google" size={18} color={theme_.text} />
                    <Text style={s.googleText}>{t('auth.google')}</Text>
                  </Pressable>

                  <View style={s.orRow}>
                    <View style={s.orLine} />
                    <Text style={s.orText}>{t('auth.or')}</Text>
                    <View style={s.orLine} />
                  </View>
                </>
              )}

              {mode === 'register' && (
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={t('auth.name')}
                  placeholderTextColor={theme_.textMuted}
                  style={s.input}
                  autoComplete="name"
                />
              )}
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder={t('auth.email')}
                placeholderTextColor={theme_.textMuted}
                style={s.input}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t('auth.password')}
                placeholderTextColor={theme_.textMuted}
                style={s.input}
                secureTextEntry
                autoComplete={mode === 'login' ? 'password' : 'new-password'}
              />

              {message && <Text style={[s.message, message.error && { color: theme_.danger }]}>{message.text}</Text>}

              <Pressable style={[s.primary, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy}>
                {busy ? (
                  <ActivityIndicator color={theme_.onAccent} />
                ) : (
                  <Text style={s.primaryText}>{mode === 'login' ? t('auth.login') : t('auth.register')}</Text>
                )}
              </Pressable>

              <Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')} style={{ marginTop: 16 }}>
                <Text style={s.switch}>{mode === 'login' ? t('auth.toRegister') : t('auth.toLogin')}</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  root: { flex: 1, backgroundColor: t.background },
  info: { color: t.textSecondary, fontSize: 15, lineHeight: 22, textAlign: 'center' as const, marginTop: 40 },
  card: {
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 18,
  },
  google: {
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.cardBorder,
    backgroundColor: t.inputBg,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 10,
  },
  googleText: { color: t.text, fontSize: 15, fontWeight: '700' as const },
  orRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, marginVertical: 16 },
  orLine: { flex: 1, height: 1, backgroundColor: t.cardBorder },
  orText: { color: t.textMuted, fontSize: 12 },
  input: {
    height: 48,
    color: t.text,
    fontSize: 15,
    backgroundColor: t.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.cardBorder,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  message: { color: t.textSecondary, fontSize: 13, lineHeight: 19, marginVertical: 6 },
  primary: {
    marginTop: 8,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primaryText: { color: t.onAccent, fontSize: 15, fontWeight: '800' as const },
  switch: { color: t.accent, fontSize: 14, fontWeight: '600' as const, textAlign: 'center' as const },
});
