import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radii, shadows } from '@/shared/theme';

export type CardVariant = 'surface' | 'soft' | 'highlight' | 'glass';

interface CardProps extends ViewProps {
  variant?: CardVariant;
  padded?: boolean;
}

export function Card({ variant = 'surface', padded = true, style, ...props }: CardProps) {
  return <View {...props} style={[styles.base, styles[variant], padded && styles.padded, style]} />;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  surface: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    ...shadows.card,
  },
  soft: {
    backgroundColor: colors.surfaceMuted,
    borderColor: 'rgba(148, 163, 255, 0.08)',
  },
  highlight: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderStrong,
  },
  glass: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: colors.glassBorder,
  },
  padded: {
    padding: 18,
  },
});
