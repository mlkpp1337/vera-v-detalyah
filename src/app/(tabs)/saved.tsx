import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { NightSky } from '../../components/NightSky';
import { HorizonLine } from '../../components/HorizonLine';
import { GlowFigure } from '../../components/GlowFigure';
import { QuestionCard } from '../../components/QuestionCard';
import { useAppData } from '../../context/AppData';
import type { Question } from '../../types';
import { colors, radius } from '../../theme/colors';

export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const { bookmarks, getQuestion } = useAppData();
  const saved = useMemo(
    () => bookmarks.map(getQuestion).filter((q): q is Question => q !== undefined),
    [bookmarks, getQuestion],
  );

  return (
    <View style={styles.root}>
      <NightSky variant="graphite" glowY={0.5} />
      <FlatList
        data={saved}
        keyExtractor={(q) => q.id}
        renderItem={({ item }) => <QuestionCard question={item} />}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 32, flexGrow: 1 }}
        ListHeaderComponent={
          <View>
            <Text style={styles.h1}>Сохранённое</Text>
            <Text style={styles.sub}>Разборы, к которым хочется вернуться</Text>
            <HorizonLine faded style={{ marginVertical: 16 }} />
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.scene}>
              <GlowFigure height={84} />
              <HorizonLine />
              <View style={{ transform: [{ scaleY: -1 }], marginTop: -2 }}>
                <GlowFigure height={84} opacity={0.12} />
              </View>
            </View>
            <Text style={styles.emptyTitle}>Пока здесь пусто</Text>
            <Text style={styles.emptyText}>
              Нажми на значок закладки у любого разбора — и он появится здесь, даже без интернета.
            </Text>
            <Pressable style={styles.button} onPress={() => router.navigate('/')}>
              <Ionicons name="compass-outline" size={18} color="#0F141D" />
              <Text style={styles.buttonText}>Найти вопрос</Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  h1: { color: colors.text, fontSize: 28, fontWeight: '800' },
  sub: { color: colors.textSecondary, fontSize: 14, marginTop: 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
  scene: { width: '100%', alignItems: 'center', marginBottom: 12 },
  emptyTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 8 },
  emptyText: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, paddingHorizontal: 24 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  buttonText: { color: '#0F141D', fontWeight: '800', fontSize: 15 },
});
