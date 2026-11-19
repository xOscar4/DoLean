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
    borderColor: colors.border,
  },
  highlight: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderStrong,
  },
  glass: {
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
  },
  padded: {
    padding: 16,
  },
});
