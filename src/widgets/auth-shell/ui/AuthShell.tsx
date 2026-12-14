import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { colors, spacing } from '@/shared/theme';
import { AppText, Card, LottieAnimation, Screen } from '@/shared/ui';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <Screen contentContainerStyle={styles.screen} padded scroll>
      {/* Logo animado (Lottie) y nombre con los colores del logo: "Do" blanco, "Lean" morado. */}
      <Animated.View entering={FadeInDown.duration(480)} style={styles.brand}>
        <LottieAnimation height={150} name="logo" width={225} />
        <AppText style={styles.wordmark} variant="display">
          Do
          <AppText color={colors.primary} style={styles.wordmark} variant="display">
            Lean
          </AppText>
        </AppText>
        <AppText color={colors.textMuted} variant="overline">
          VOZ · IDEAS · CLARIDAD
        </AppText>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(180).duration(520)}>
        <Card style={styles.card}>
          <View style={styles.header}>
            <AppText variant="title">{title}</AppText>
            <AppText color={colors.textMuted} variant="body">
              {subtitle}
            </AppText>
          </View>

          {children}

          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Card>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.xxl,
    justifyContent: 'center',
    paddingBottom: 32,
    paddingTop: 16,
  },
  brand: {
    alignItems: 'center',
    gap: spacing.xxs,
  },
  wordmark: {
    letterSpacing: -1,
  },
  card: {
    gap: spacing.xl,
    padding: 22,
  },
  header: {
    gap: spacing.sm,
  },
  footer: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingTop: 18,
  },
});
