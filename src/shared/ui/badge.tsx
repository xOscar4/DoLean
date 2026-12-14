import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/shared/theme';

import { AppText } from './text';

export type BadgeTone = 'primary' | 'accent' | 'success' | 'danger' | 'neutral';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: ReactNode;
}

const surfaceByTone: Record<BadgeTone, string> = {
  primary: colors.primarySoft,
  accent: colors.accentSoft,
  success: colors.successSoft,
  danger: colors.dangerSoft,
  neutral: colors.glass,
};

const textByTone: Record<BadgeTone, string> = {
  primary: colors.primary,
  accent: colors.accent,
  success: colors.success,
  danger: colors.danger,
  neutral: colors.textSecondary,
};

export function Badge({ label, tone = 'neutral', icon }: BadgeProps) {
  return (
    <View style={[styles.base, { backgroundColor: surfaceByTone[tone] }]}>
      {icon}
      <AppText color={textByTone[tone]} style={styles.label} variant="caption">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radii.sm,
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  label: {
    fontWeight: '600',
  },
});
