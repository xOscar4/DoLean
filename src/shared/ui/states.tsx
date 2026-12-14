import { CheckCircle2, CircleAlert, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/shared/theme';

import { Button } from './button';
import { LottieAnimation } from './lottie-animation';
import { AppText } from './text';

export type AlertTone = 'danger' | 'warning' | 'info' | 'success';

interface InlineAlertProps {
  message?: string | null;
  tone?: AlertTone;
}

const toneColors: Record<AlertTone, { background: string; border: string; text: string }> = {
  danger: {
    background: colors.dangerSoft,
    border: colors.dangerBorder,
    text: colors.danger,
  },
  warning: {
    background: colors.warningSoft,
    border: colors.warningBorder,
    text: colors.warning,
  },
  info: {
    background: colors.infoSoft,
    border: colors.infoBorder,
    text: colors.info,
  },
  success: {
    background: colors.successSoft,
    border: colors.successBorder,
    text: colors.success,
  },
};

export function InlineAlert({ message, tone = 'danger' }: InlineAlertProps) {
  if (!message) {
    return null;
  }

  const palette = toneColors[tone];
  const Icon = tone === 'success' ? CheckCircle2 : CircleAlert;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.alert,
        { backgroundColor: palette.background, borderColor: palette.border },
      ]}
    >
      <Icon color={palette.text} size={17} />
      <AppText color={palette.text} style={styles.alertText} variant="caption">
        {message}
      </AppText>
    </View>
  );
}

interface LoadingStateProps {
  message?: string;
  compact?: boolean;
}

export function LoadingState({ message = 'Cargando información...', compact = false }: LoadingStateProps) {
  return (
    <View style={[styles.state, compact ? styles.stateCompact : null]}>
      <ActivityIndicator color={colors.primary} size="large" />
      <AppText color={colors.textMuted} style={styles.stateText} variant="caption">
        {message}
      </AppText>
    </View>
  );
}

interface ErrorStateProps {
  message?: string;
  title?: string;
  onRetry?: () => void;
  /** Texto del botón de acción. Usar otro verbo cuando la acción navega en vez de reintentar. */
  retryLabel?: string;
  compact?: boolean;
}

export function ErrorState({
  message = 'No pudimos cargar la información.',
  title = 'Algo salió mal',
  onRetry,
  retryLabel = 'Reintentar',
  compact = false,
}: ErrorStateProps) {
  return (
    <View style={[styles.state, compact ? styles.stateCompact : null]}>
      <View style={styles.iconWrap}>
        <CircleAlert color={colors.danger} size={26} />
      </View>
      <AppText align="center" variant="subtitle">
        {title}
      </AppText>
      <AppText align="center" color={colors.textMuted} style={styles.description} variant="body">
        {message}
      </AppText>
      {onRetry ? (
        <Button label={retryLabel} onPress={onRetry} size="sm" variant="secondary" />
      ) : null}
    </View>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}: EmptyStateProps) {
  return (
    <View style={[styles.state, compact ? styles.stateCompact : null]}>
      {/* Nota animada en los estados vacíos amplios; el icono se mantiene en los compactos. */}
      {compact ? (
        <View style={styles.emptyIcon}>
          <Icon color={colors.primary} size={28} />
        </View>
      ) : (
        <LottieAnimation name="empty" size={130} />
      )}
      <AppText align="center" variant="subtitle">
        {title}
      </AppText>
      {description ? (
        <AppText align="center" color={colors.textMuted} style={styles.description} variant="body">
          {description}
        </AppText>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  alertText: {
    flex: 1,
  },
  state: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 42,
  },
  stateCompact: {
    flex: 0,
    paddingVertical: 24,
  },
  stateText: {
    marginTop: 2,
  },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: 26,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: 26,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  description: {
    maxWidth: 320,
  },
  action: {
    marginTop: 4,
  },
});
