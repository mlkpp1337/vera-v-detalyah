import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../services/supabase';
import { useTheme } from '../context/Settings';

/**
 * Сюда ведёт ссылка из письма подтверждения и (на Android) возврат после входа через Google.
 * Обмениваем одноразовый code на сессию и уходим в профиль.
 */
export default function AuthCallback() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const theme = useTheme();

  useEffect(() => {
    const finish = () => router.replace('/profile');
    if (supabase && typeof code === 'string' && code.length > 0) {
      supabase.auth
        .exchangeCodeForSession(code)
        .catch(() => undefined)
        .finally(finish);
    } else {
      finish();
    }
  }, [code]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background }}>
      <ActivityIndicator color={theme.accent} />
    </View>
  );
}
