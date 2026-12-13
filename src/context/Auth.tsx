import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { unregisterPush } from '../services/push';
import { config, isSupabaseConfigured } from '../config';

WebBrowser.maybeCompleteAuthSession();

export type Profile = { id: string; email: string | null; displayName: string | null; avatarUrl: string | null; role: 'user' | 'admin' };

type AuthValue = {
  available: boolean;
  /** false — Google в Supabase точно выключен; кнопку не показываем. */
  googleEnabled: boolean;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  /** Возвращает true, если нужно подтвердить email из письма. */
  signUp: (email: string, password: string, name: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Перечитать профиль после изменения имени или аватара. */
  refreshProfile: () => Promise<void>;
};

const Ctx = createContext<AuthValue | null>(null);

/** Адрес возврата после входа через Google. Его нужно добавить в Supabase → Authentication → URL Configuration. */
export const authRedirectUrl = Linking.createURL('auth-callback');

export const GOOGLE_DISABLED = 'google-disabled';

/** Включён ли провайдер Google в Supabase (GET /auth/v1/settings → external.google). null — узнать не удалось. */
async function fetchGoogleEnabled(): Promise<boolean | null> {
  if (!isSupabaseConfigured) return false;
  try {
    const res = await fetch(`${config.supabaseUrl}/auth/v1/settings`, { headers: { apikey: config.supabaseAnonKey } });
    if (!res.ok) return null;
    const json: unknown = await res.json();
    const external = (json as { external?: Record<string, unknown> } | null)?.external;
    return typeof external?.google === 'boolean' ? external.google : null;
  } catch {
    return null;
  }
}

async function loadProfile(session: Session | null): Promise<Profile | null> {
  if (!supabase || !session) return null;
  const { data } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, role')
    .eq('id', session.user.id)
    .maybeSingle();
  return {
    id: session.user.id,
    email: session.user.email ?? null,
    displayName: (data?.display_name as string | null) ?? (session.user.user_metadata?.full_name as string | undefined) ?? null,
    avatarUrl: (data?.avatar_url as string | null) ?? null,
    role: data?.role === 'admin' ? 'admin' : 'user',
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    fetchGoogleEnabled().then(setGoogleEnabled);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadProfile(session)
      .then((p) => !cancelled && setProfile(p))
      .catch(() => !cancelled && setProfile(null));
    return () => {
      cancelled = true;
    };
  }, [session]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('not configured');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (email: string, password: string, name: string) => {
    if (!supabase) throw new Error('not configured');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: authRedirectUrl },
    });
    if (error) throw error;
    return !data.session;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) throw new Error('not configured');
    // Перепроверяем: провайдер могли включить после запуска приложения.
    const enabled = await fetchGoogleEnabled();
    if (enabled !== null) setGoogleEnabled(enabled);
    if (enabled === false) throw new Error(GOOGLE_DISABLED);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: authRedirectUrl, skipBrowserRedirect: true },
    });
    if (error) throw error;
    const result = await WebBrowser.openAuthSessionAsync(data.url, authRedirectUrl);
    if (result.type !== 'success') return;
    const { queryParams } = Linking.parse(result.url);
    const code = typeof queryParams?.code === 'string' ? queryParams.code : null;
    const errDesc = typeof queryParams?.error_description === 'string' ? queryParams.error_description : null;
    if (errDesc) throw new Error(errDesc);
    if (!code) throw new Error('no auth code in redirect');
    const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
    if (exErr) throw exErr;
  }, []);

  const signOut = useCallback(async () => {
    await unregisterPush().catch(() => undefined);
    if (supabase) await supabase.auth.signOut();
  }, []);

  const refreshProfile = useCallback(async () => {
    setProfile(await loadProfile(session));
  }, [session]);

  const value = useMemo<AuthValue>(
    () => ({
      available: !!supabase,
      googleEnabled: googleEnabled !== false,
      session,
      profile,
      isAdmin: profile?.role === 'admin',
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      refreshProfile,
    }),
    [googleEnabled, session, profile, loading, signIn, signUp, signInWithGoogle, signOut, refreshProfile],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
