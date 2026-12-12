import React, { useMemo } from 'react';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { skyPalettes, type SkyVariant } from '../theme/colors';
import { useSettings } from '../context/Settings';

type Props = {
  variant?: SkyVariant;
  /** Доля высоты экрана, где центр тёплого свечения (0 — верх, 1 — низ). */
  glowY?: number;
  /** Рисовать небо независимо от темы (заставка). */
  force?: boolean;
};

type Star = { x: number; y: number; r: number; amber: boolean; opacity: number };

// Детерминированный генератор: звёзды не «прыгают» при перерисовке.
function makeStars(count: number, width: number, height: number, seed: number): Star[] {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => ({
    x: rand() * width,
    y: rand() * height,
    r: 0.6 + rand() * 1.4,
    amber: rand() < 0.35,
    opacity: 0.35 + rand() * 0.6,
  }));
}

const DASH = '4 4';
const STROKE = 'rgba(255,255,255,0.16)';

function DashedCross({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <G stroke={STROKE} strokeWidth={1.2} strokeDasharray={DASH}>
      <Line x1={x} y1={y - size} x2={x} y2={y + size} />
      <Line x1={x - size * 0.55} y1={y - size * 0.4} x2={x + size * 0.55} y2={y - size * 0.4} />
    </G>
  );
}

function DashedStar({ x, y, r }: { x: number; y: number; r: number }) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(x + radius * Math.cos(a)).toFixed(1)},${(y + radius * Math.sin(a)).toFixed(1)}`);
  }
  return (
    <Path d={`M${pts.join(' L')} Z`} stroke={STROKE} strokeWidth={1.2} strokeDasharray={DASH} fill="none" />
  );
}

function DashedHeart({ x, y, s }: { x: number; y: number; s: number }) {
  const d = `M${x},${y + s * 0.9} C${x - s * 1.4},${y} ${x - s * 0.9},${y - s} ${x},${y - s * 0.35} C${x + s * 0.9},${y - s} ${x + s * 1.4},${y} ${x},${y + s * 0.9} Z`;
  return <Path d={d} stroke={STROKE} strokeWidth={1.2} strokeDasharray={DASH} fill="none" />;
}

function DashedCandle({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <G stroke={STROKE} strokeWidth={1.2} strokeDasharray={DASH} fill="none">
      <Rect x={x - h * 0.18} y={y} width={h * 0.36} height={h} />
      <Path d={`M${x},${y - 4} C${x - 5},${y - 12} ${x},${y - 18} ${x},${y - 22} C${x + 2},${y - 16} ${x + 5},${y - 12} ${x},${y - 4} Z`} />
    </G>
  );
}

/**
 * Фон «ночное небо» из видео: градиент, мягкое свечение, звёзды и пунктирные символы.
 * В однотонных темах — просто фон темы.
 */
export function NightSky({ variant = 'graphite', glowY = 0.38, force = false }: Props) {
  const { theme_: theme, wallpaper, wallpaperDim } = useSettings();
  const { width, height } = useWindowDimensions();
  const palette = skyPalettes[variant];
  const stars = useMemo(() => makeStars(46, width, height, 7919), [width, height]);

  // Свои обои заменяют фон на всех экранах, кроме заставки.
  if (wallpaper && !force) {
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }]} pointerEvents="none">
        <Image source={{ uri: wallpaper }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.dark ? '#000000' : '#FFFFFF', opacity: wallpaperDim }]} />
      </View>
    );
  }

  if (!theme.showSky && !force) {
    return <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }]} pointerEvents="none" />;
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={[palette.top, palette.bottom]} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy={`${glowY * 100}%`} rx="65%" ry="38%">
            <Stop offset="0" stopColor={palette.glow} stopOpacity={palette.glowOpacity} />
            <Stop offset="0.55" stopColor={palette.glow} stopOpacity={palette.glowOpacity * 0.35} />
            <Stop offset="1" stopColor={palette.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#glow)" />

        {stars.map((st, i) => (
          <Circle key={i} cx={st.x} cy={st.y} r={st.r} fill={st.amber ? '#F5A623' : '#C9D3E6'} opacity={st.opacity} />
        ))}

        <DashedCross x={width * 0.12} y={height * 0.13} size={24} />
        <DashedStar x={width * 0.86} y={height * 0.18} r={26} />
        <DashedCross x={width * 0.07} y={height * 0.55} size={20} />
        <DashedStar x={width * 0.88} y={height * 0.5} r={22} />
        <DashedHeart x={width * 0.8} y={height * 0.84} s={22} />
        <DashedCandle x={width * 0.14} y={height * 0.88} h={36} />
      </Svg>
    </View>
  );
}
