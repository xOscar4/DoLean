import { Platform } from 'react-native';

export const colors = {
  background: '#090B0E',
  surface: '#15191F',
  surfaceElevated: '#1A1F26',
  surfaceMuted: '#111419',
  border: '#272C34',
  borderStrong: '#373D47',
  primary: '#FF7138',
  primaryStrong: '#F2602A',
  primarySoft: 'rgba(255, 113, 56, 0.16)',
  // Mismo tono que primary con alfa 0: permite interpolar el fondo sin pasar por gris.
  primaryTransparent: 'rgba(255, 113, 56, 0)',
  primaryGlow: 'rgba(255, 113, 56, 0.07)',
  // Texto e iconos sobre fondo naranja: el blanco solo alcanza 2.7:1, este tono 7.2:1.
  onPrimary: '#090B0E',
  accent: '#B6FF68',
  accentSoft: 'rgba(182, 255, 104, 0.14)',
  info: '#77A7FF',
  infoSoft: 'rgba(119, 167, 255, 0.16)',
  infoBorder: 'rgba(119, 167, 255, 0.3)',
  infoGlow: 'rgba(119, 167, 255, 0.04)',
  text: '#E8E9E6',
  textSecondary: '#B8BDC4',
  textMuted: '#8E959F',
  textFaint: '#808791',
  danger: '#FF5D5D',
  dangerSoft: 'rgba(255, 93, 93, 0.14)',
  dangerBorder: 'rgba(255, 93, 93, 0.3)',
  success: '#B6FF68',
  successSoft: 'rgba(182, 255, 104, 0.14)',
  successBorder: 'rgba(182, 255, 104, 0.28)',
  warning: '#FFB547',
  warningSoft: 'rgba(255, 181, 71, 0.14)',
  warningBorder: 'rgba(255, 181, 71, 0.28)',
  white: '#FFFFFF',
  overlay: 'rgba(5, 6, 8, 0.78)',
  glass: 'rgba(232, 233, 230, 0.08)',
  glassBorder: 'rgba(232, 233, 230, 0.16)',
  track: 'rgba(232, 233, 230, 0.1)',
} as const;

export const gradients = {
  app: ['#090B0E', '#0B0D11', '#0D1014'] as const,
  hero: ['#2A1B13', '#1A1D22', '#15191F'] as const,
  heroSoft: ['#221A16', '#181C21', '#15191F'] as const,
  primary: ['#FF9A5F', '#FF7138'] as const,
  avatar: ['#FF8A4C', '#E85F2A'] as const,
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radii = {
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12,
  xxl: 16,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
    letterSpacing: -1,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
  },
  bodyStrong: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '600',
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  overline: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  mono: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    letterSpacing: 0.3,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
} as const;

export const layout = {
  screenPadding: 20,
  maxContentWidth: 720,
  tabBarInset: 12,
} as const;

export const shadows = {
  card:
    Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.28,
        shadowRadius: 16,
      },
      android: { elevation: 4 },
      default: {},
    }) ?? {},
} as const;
