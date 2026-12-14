import { Platform } from 'react-native';

// Paleta basada en el logo de DoLean: morado sobre fondo casi negro con matiz violeta.
export const colors = {
  background: '#0A0712',
  // Superficies algo más claras que el fondo para que las tarjetas se distingan sin depender
  // solo del borde. Contraste comprobado: textFaint ≥ 4.7:1 sobre surfaceElevated.
  surface: '#1A1427',
  surfaceElevated: '#221A31',
  surfaceMuted: '#120E1B',
  border: '#2E2640',
  borderStrong: '#40364F',
  primary: '#A866FF',
  primaryStrong: '#8B45F0',
  primarySoft: 'rgba(168, 102, 255, 0.16)',
  // Mismo tono que primary con alfa 0: permite interpolar el fondo sin pasar por gris.
  primaryTransparent: 'rgba(168, 102, 255, 0)',
  primaryGlow: 'rgba(168, 102, 255, 0.08)',
  primarySubtle: 'rgba(168, 102, 255, 0.12)',
  primaryBorder: 'rgba(168, 102, 255, 0.35)',
  // Texto e iconos sobre fondos morados. Contraste del blanco (WCAG): #9149F0 4.8:1,
  // primaryStrong 5.0:1, #7C3AED 5.7:1. Sobre `primary` (#A866FF) solo 3.5:1: no usar texto blanco ahí.
  onPrimary: '#FFFFFF',
  accent: '#B6FF68',
  accentSoft: 'rgba(182, 255, 104, 0.14)',
  info: '#77A7FF',
  infoSoft: 'rgba(119, 167, 255, 0.16)',
  infoBorder: 'rgba(119, 167, 255, 0.3)',
  infoGlow: 'rgba(119, 167, 255, 0.04)',
  text: '#EEEAF5',
  textSecondary: '#BEB7CC',
  textMuted: '#968EA6',
  textFaint: '#8D859D',
  danger: '#FF5D73',
  dangerSoft: 'rgba(255, 93, 115, 0.14)',
  dangerBorder: 'rgba(255, 93, 115, 0.3)',
  dangerStrong: '#C93A3A',
  success: '#B6FF68',
  successSoft: 'rgba(182, 255, 104, 0.14)',
  successBorder: 'rgba(182, 255, 104, 0.28)',
  warning: '#FFB547',
  warningSoft: 'rgba(255, 181, 71, 0.14)',
  warningBorder: 'rgba(255, 181, 71, 0.28)',
  white: '#FFFFFF',
  overlay: 'rgba(6, 4, 12, 0.8)',
  glass: 'rgba(238, 234, 245, 0.08)',
  glassBorder: 'rgba(238, 234, 245, 0.16)',
  track: 'rgba(238, 234, 245, 0.1)',
  // Velo oscuro sobre tarjetas con degradado (p. ej. el bloque del micrófono).
  scrim: 'rgba(9, 11, 14, 0.45)',
  // Teclas del piano roll: imitan un teclado real, por eso no siguen la paleta morada.
  pianoWhiteKey: '#D9DBD7',
  pianoBlackKey: '#0E1115',
} as const;

export const gradients = {
  app: ['#0A0712', '#0C0916', '#0F0B1B'] as const,
  hero: ['#2B1748', '#1D162C', '#1A1427'] as const,
  heroSoft: ['#22163A', '#1C152D', '#1A1427'] as const,
  // Tarjetas destacadas (grabación rápida, añadir audio): terminan en `surface` para fundirse.
  feature: ['#3A1D66', '#26183F', '#1A1427'] as const,
  // Botones: el inicio #9149F0 garantiza 4.5:1 con el texto blanco en todo el degradado.
  primary: ['#9149F0', '#7C3AED'] as const,
  avatar: ['#B57BFF', '#7C3AED'] as const,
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

// Bordes más redondeados: botones/iconos 12, tarjetas 16, bloques grandes 20, hojas modales 24.
export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

/**
 * Fuentes de marca (Poppins, cargadas en app/_layout.tsx). Con una fuente personalizada el grosor
 * lo da el archivo de fuente, por eso estas variantes no usan `fontWeight`.
 */
export const fonts = {
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

// Títulos, etiquetas y botones con Poppins; el texto de lectura con la fuente del sistema.
// Tamaños mínimos para móvil: cuerpo 16 px y texto secundario 13 px.
export const typography = {
  display: {
    fontFamily: fonts.bold,
    fontSize: 34,
    lineHeight: 44,
    letterSpacing: -0.8,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 25,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    lineHeight: 26,
    letterSpacing: -0.1,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  },
  bodyStrong: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  overline: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.4,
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
