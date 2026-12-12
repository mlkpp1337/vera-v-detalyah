export const radius = {
  card: 16,
  pill: 999,
} as const;

/** Фоны сцен, повторяющие палитру видео: ночное небо, синяя ночь, тёплый закат. */
export type SkyVariant = 'graphite' | 'night' | 'warm';

export const SKY_VARIANTS: SkyVariant[] = ['night', 'warm', 'graphite'];

export const skyPalettes: Record<
  SkyVariant,
  { top: string; bottom: string; glow: string; glowOpacity: number }
> = {
  graphite: { top: '#0B0F18', bottom: '#0F141D', glow: '#F5A623', glowOpacity: 0.22 },
  night: { top: '#0C1426', bottom: '#0F141D', glow: '#3B5BA8', glowOpacity: 0.35 },
  warm: { top: '#2A1608', bottom: '#120B07', glow: '#F5A623', glowOpacity: 0.38 },
};

/** sky — оформление как в видео; остальные — спокойные однотонные темы без фонов. */
export type ThemeName = 'sky' | 'gray' | 'black' | 'light';

export const THEME_NAMES: ThemeName[] = ['sky', 'gray', 'black', 'light'];

export type Theme = {
  name: ThemeName;
  dark: boolean;
  showSky: boolean;
  background: string;
  card: string;
  cardTranslucent: string;
  cardBorder: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  accentSoft: string;
  accentBorder: string;
  tabBar: string;
  tabBorder: string;
  inputBg: string;
  horizon: string;
  overlay: string;
  danger: string;
};

const darkBase = {
  dark: true,
  text: '#FFFFFF',
  textSecondary: '#B8C1D1',
  textMuted: 'rgba(255, 255, 255, 0.45)',
  accent: '#F5A623',
  onAccent: '#0F141D',
  accentSoft: 'rgba(245, 166, 35, 0.08)',
  accentBorder: 'rgba(245, 166, 35, 0.55)',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  horizon: '#FFFFFF',
  danger: '#FF6B5E',
} as const;

export const themes: Record<ThemeName, Theme> = {
  sky: {
    ...darkBase,
    name: 'sky',
    showSky: true,
    background: '#0F141D',
    card: '#171E2B',
    cardTranslucent: 'rgba(23, 30, 43, 0.92)',
    tabBar: '#0B1019',
    tabBorder: 'rgba(255, 255, 255, 0.12)',
    inputBg: '#111723',
    overlay: 'rgba(15, 20, 29, 0.6)',
  },
  gray: {
    ...darkBase,
    name: 'gray',
    showSky: false,
    background: '#1E2024',
    card: '#2A2D33',
    cardTranslucent: '#2A2D33',
    tabBar: '#18191C',
    tabBorder: 'rgba(255, 255, 255, 0.1)',
    inputBg: '#232529',
    overlay: 'rgba(42, 45, 51, 0.9)',
  },
  black: {
    ...darkBase,
    name: 'black',
    showSky: false,
    background: '#000000',
    card: '#111111',
    cardTranslucent: '#111111',
    cardBorder: 'rgba(255, 255, 255, 0.1)',
    tabBar: '#000000',
    tabBorder: 'rgba(255, 255, 255, 0.12)',
    inputBg: '#0A0A0A',
    overlay: 'rgba(17, 17, 17, 0.9)',
  },
  light: {
    name: 'light',
    dark: false,
    showSky: false,
    background: '#F4F5F7',
    card: '#FFFFFF',
    cardTranslucent: '#FFFFFF',
    cardBorder: 'rgba(15, 20, 29, 0.1)',
    text: '#121722',
    textSecondary: '#3E4757',
    textMuted: 'rgba(18, 23, 34, 0.5)',
    accent: '#D48806',
    onAccent: '#FFFFFF',
    accentSoft: 'rgba(212, 136, 6, 0.08)',
    accentBorder: 'rgba(212, 136, 6, 0.55)',
    tabBar: '#FFFFFF',
    tabBorder: 'rgba(15, 20, 29, 0.1)',
    inputBg: '#F0F1F4',
    horizon: '#D48806',
    overlay: 'rgba(255, 255, 255, 0.9)',
    danger: '#D93A2B',
  },
};
