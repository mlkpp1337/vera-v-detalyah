import React, { useCallback, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../components/NightSky';
import { Toast } from '../components/Toast';
import { ScreenHeader } from '../components/ScreenHeader';
import { submitSuggestion } from '../services/suggestionsService';
import { useSettings, useThemedStyles } from '../context/Settings';
import { radius, type Theme } from '../theme/colors';

/** «Задать свой вопрос»: открывается со вкладки «Вопросы». */
export default function AskScreen() {
  const insets = useSafeAreaInsets();
  const { t, theme_, lang } = useSettings();
  const s = useThemedStyles(makeStyles);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await submitSuggestion(text, lang);
      setText('');
      setToast({ title: t('about.sentTitle'), message: res.savedTo === 'cloud' ? t('about.sentCloud') : t('about.sentLocal') });
    } catch {
      setToast({ title: t('about.failTitle'), message: t('about.failText') });
    } finally {
      setSending(false);
    }
  };

  const disabled = !text.trim() || sending;

  return (
    <View style={s.root}>
      <NightSky variant="night" glowY={0.2} />
      <ScreenHeader />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 48 }} keyboardShouldPersistTaps="handled">
          <Text style={s.h1}>{t('questions.askTitle')}</Text>
          <Text style={s.p}>{t('about.suggestSub')}</Text>
          <View style={s.card}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={t('about.suggestPlaceholder')}
              placeholderTextColor={theme_.textMuted}
              style={s.input}
              multiline
              autoFocus
              maxLength={1000}
              textAlignVertical="top"
            />
            <Pressable
              onPress={send}
              disabled={disabled}
              style={({ pressed }) => [s.primary, disabled && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}
            >
              {sending ? (
                <ActivityIndicator color={theme_.onAccent} />
              ) : (
                <>
                  <Ionicons name="send" size={16} color={theme_.onAccent} />
                  <Text style={s.primaryText}>{t('about.send')}</Text>
                </>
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
  h1: { color: t.text, fontSize: 28, fontWeight: '800' as const, marginTop: 8 },
  p: { color: t.textSecondary, fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 16 },
  card: {
    backgroundColor: t.cardTranslucent,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 16,
  },
  input: {
    minHeight: 140,
    color: t.text,
    fontSize: 15,
    lineHeight: 21,
    backgroundColor: t.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.cardBorder,
    padding: 12,
  },
  primary: {
    marginTop: 12,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: t.accent,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  primaryText: { color: t.onAccent, fontSize: 15, fontWeight: '800' as const },
});
