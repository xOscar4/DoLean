import { Platform } from 'react-native';

export const colors = {
  background: '#070A18',
  backgroundDeep: '#05070F',
  backgroundSoft: '#0A0F22',
  surface: '#111731',
  surfaceElevated: '#161D3B',
  surfaceMuted: '#0D1329',
  border: 'rgba(148, 163, 255, 0.14)',
  borderStrong: 'rgba(148, 163, 255, 0.26)',
  primary: '#8B6CFF',
  primaryStrong: '#6D4AFF',
  primaryDark: '#4C2ED8',
  primarySoft: 'rgba(139, 108, 255, 0.16)',
  accent: '#67E8F9',
  accentSoft: 'rgba(103, 232, 249, 0.14)',
  text: '#F6F7FF',
  textSecondary: '#B6BEDC',
  textMuted: '#8C96BA',
  textFaint: '#5F6A8E',
  danger: '#FB7185',
  dangerSoft: 'rgba(251, 113, 133, 0.14)',
  success: '#34D399',
  successSoft: 'rgba(52, 211, 153, 0.14)',
  warning: '#FBBF24',
  white: '#FFFFFF',
  overlay: 'rgba(4, 6, 15, 0.74)',
  glass: 'rgba(255, 255, 255, 0.12)',
  glassBorder: 'rgba(255, 255, 255, 0.22)',
} as const;

export const gradients = {
  app: ['#070A18', '#090D20', '#0B0820'] as const,
  hero: ['#2A1A72', '#5B3DF5', '#8B6CFF'] as const,
  heroSoft: ['#241457', '#3D2AA8', '#6B4DF0'] as const,
  primary: ['#9B7BFF', '#6D4AFF'] as const,
  avatar: ['#7C5CFF', '#3B82F6'] as const,
  danger: ['#FB7185', '#E11D48'] as const,
  glow: ['rgba(139, 108, 255, 0.34)', 'rgba(139, 108, 255, 0)'] as const,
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
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  xxl: 32,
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
        shadowColor: '#02030A',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.32,
        shadowRadius: 26,
      },
      android: { elevation: 6 },
      default: {},
    }) ?? {},
  floating:
    Platform.select({
      ios: {
        shadowColor: '#6D4AFF',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
      },
      android: { elevation: 8 },
      default: {},
    }) ?? {},
} as const;
