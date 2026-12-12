import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme/colors';
import type { Scripture } from '../types';

/** Блок «Место из Писания»: золотая рамка, ссылка-бейдж на рамке, как в видео (Иоанна 1:29). */
export function ScriptureBlock({ scripture, title }: { scripture: Scripture; title?: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.box}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        <Text style={styles.text}>«{scripture.text}»</Text>
      </View>
      <View style={styles.refPill}>
        <Text style={styles.refText}>{scripture.reference.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 14, marginBottom: 6, paddingTop: 12 },
  box: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.card,
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 18,
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  title: { color: colors.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 8, textAlign: 'center' },
  text: { color: colors.text, fontSize: 17, lineHeight: 26, fontWeight: '600', textAlign: 'center' },
  refPill: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    backgroundColor: '#141A28',
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  refText: { color: colors.text, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
});
