import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

type Props = {
  style?: ViewStyle;
  /** Затухание к краям — для разделителей внутри контента. */
  faded?: boolean;
  color?: string;
};

/** Тонкая светящаяся линия горизонта — символ света из видео. */
export function HorizonLine({ style, faded = false, color = '#FFFFFF' }: Props) {
  if (faded) {
    return (
      <View style={[styles.wrap, style]}>
        <LinearGradient
          colors={['transparent', color, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.glow}
        />
        <LinearGradient
          colors={['transparent', color, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.line}
        />
      </View>
    );
  }
  return (
    <View style={[styles.wrap, style]}>
      <View style={[styles.glow, { backgroundColor: color }]} />
      <View style={[styles.line, { backgroundColor: color, shadowColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 10, justifyContent: 'center', width: '100%' },
  glow: { position: 'absolute', left: 0, right: 0, height: 8, opacity: 0.12, borderRadius: 4 },
  line: {
    height: 1.5,
    opacity: 0.9,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
});
