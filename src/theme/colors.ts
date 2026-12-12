export const colors = {
  background: '#0F141D',
  card: '#171E2B',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  text: '#FFFFFF',
  textSecondary: '#B8C1D1',
  textMuted: 'rgba(255, 255, 255, 0.45)',
  accent: '#F5A623',
  accentSoft: 'rgba(245, 166, 35, 0.08)',
  accentBorder: 'rgba(245, 166, 35, 0.55)',
  coral: '#FF7A45',
  horizon: '#FFFFFF',
} as const;

export const radius = {
  card: 16,
  pill: 999,
} as const;

/** Фоны сцен, повторяющие палитру видео: ночное небо, синяя ночь, тёплый закат. */
export type SkyVariant = 'graphite' | 'night' | 'warm';

export const skyPalettes: Record<
  SkyVariant,
  { top: string; bottom: string; glow: string; glowOpacity: number }
> = {
  graphite: { top: '#0B0F18', bottom: '#0F141D', glow: '#F5A623', glowOpacity: 0.22 },
  night: { top: '#0C1426', bottom: '#0F141D', glow: '#3B5BA8', glowOpacity: 0.35 },
  warm: { top: '#2A1608', bottom: '#120B07', glow: '#F5A623', glowOpacity: 0.38 },
};
