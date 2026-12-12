import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NightSky } from '../../components/NightSky';
import { HorizonLine } from '../../components/HorizonLine';
import { Badge } from '../../components/Badge';
import { Toast } from '../../components/Toast';
import { submitSuggestion } from '../../services/suggestionsService';
import { config } from '../../config';
import { colors, radius } from '../../theme/colors';

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await submitSuggestion(text);
      setText('');
      setToast({
        title: 'Вопрос принят 🙏',
        message:
          res.savedTo === 'cloud'
            ? 'Спасибо! Мы получили твой вопрос и постараемся его разобрать.'
            : 'Спасибо! Вопрос сохранён и будет учтён при подготовке новых разборов.',
      });
    } catch {
      setToast({ title: 'Не получилось', message: 'Попробуй ещё раз чуть позже.' });
    } finally {
      setSending(false);
    }
  };

  const openTikTok = () => {
    if (config.tiktokChannelUrl) Linking.openURL(config.tiktokChannelUrl).catch(() => undefined);
  };

  return (
    <View style={styles.root}>
      <NightSky variant="warm" glowY={0.2} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 48 }}
          keyboardShouldPersistTaps="handled"
        >
          <Badge label="О проекте" />
          <Text style={styles.h1}>
            Вера <Text style={{ color: colors.accent }}>в деталях</Text>
          </Text>
          <Text style={styles.p}>
            Короткие и честные разборы сложных вопросов о вере и Библии — продолжение TikTok-канала. Каждый ответ
            опирается на Писание: суть за 15 секунд, место из Библии и подробный разбор для тех, кто хочет глубже.
          </Text>

          <HorizonLine faded color={colors.accent} style={{ marginVertical: 20 }} />

          <View style={[styles.card, styles.supportCard]}>
            <View style={styles.supportIcon}>
              <Ionicons name="book-outline" size={22} color={colors.accent} />
            </View>
            <Text style={styles.cardTitle}>Духовная поддержка</Text>
            <Text style={styles.supportText}>
              Материалы и библейские разборы подготовлены при поддержке пастора Арсентьева Вадима Александровича,
              церковь «Освобождение», г. Петропавловск.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Предложить вопрос для разбора</Text>
            <Text style={styles.cardSub}>Что тебя волнует? Напиши тему или вопрос — возможно, следующий разбор будет о нём.</Text>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Например: «Почему Бог допускает страдания?»"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />
            <Pressable
              onPress={send}
              disabled={!text.trim() || sending}
              style={({ pressed }) => [styles.primary, (!text.trim() || sending) && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}
            >
              {sending ? (
                <ActivityIndicator color="#0F141D" />
              ) : (
                <>
                  <Ionicons name="send" size={16} color="#0F141D" />
                  <Text style={styles.primaryText}>Отправить вопрос</Text>
                </>
              )}
            </Pressable>
          </View>

          <Pressable
            onPress={openTikTok}
            disabled={!config.tiktokChannelUrl}
            style={({ pressed }) => [styles.secondary, !config.tiktokChannelUrl && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="logo-tiktok" size={18} color={colors.text} />
            <Text style={styles.secondaryText}>Наш TikTok-канал</Text>
          </Pressable>
          {!config.tiktokChannelUrl && <Text style={styles.hint}>Ссылка на канал скоро появится</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
      <Toast visible={toast !== null} title={toast?.title ?? ''} message={toast?.message ?? ''} onHide={hideToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  h1: { color: colors.text, fontSize: 30, fontWeight: '800', marginTop: 14 },
  p: { color: colors.textSecondary, fontSize: 15, lineHeight: 24, marginTop: 10 },
  card: {
    backgroundColor: 'rgba(23, 30, 43, 0.94)',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 18,
    marginBottom: 16,
  },
  supportCard: { borderColor: colors.accentBorder, backgroundColor: 'rgba(30, 24, 18, 0.94)', alignItems: 'center' },
  supportIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    backgroundColor: colors.accentSoft,
  },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  cardSub: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 6 },
  supportText: { color: colors.textSecondary, fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 8 },
  input: {
    minHeight: 96,
    marginTop: 14,
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
    backgroundColor: '#111723',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 12,
  },
  primary: {
    marginTop: 12,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: { color: '#0F141D', fontSize: 15, fontWeight: '800' },
  secondary: {
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(15, 20, 29, 0.6)',
  },
  secondaryText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  hint: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 8 },
});
