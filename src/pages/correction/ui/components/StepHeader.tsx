import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

interface StepHeaderProps {
  step: number;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}

/** Encabezado de paso numerado (1, 2, 3…) para guiar el formulario de corrección. */
export function StepHeader({ step, title, subtitle, right }: StepHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.badge}>
        <AppText color={colors.onPrimary} variant="label">
          {step}
        </AppText>
      </View>
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? (
          <AppText color={colors.textMuted} numberOfLines={2} variant="caption">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  badge: {
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: 13,
    height: 26,
    justifyContent: 'center',
    width: 26,
  },
  text: {
    flex: 1,
    gap: 1,
  },
});
