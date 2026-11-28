import { LinearGradient } from 'expo-linear-gradient';
import { AudioLines } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { colors, gradients, radii } from '@/shared/theme';
import { AppText, Card, Screen, Waveform } from '@/shared/ui';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <Screen contentContainerStyle={styles.screen} padded scroll>
      <Animated.View entering={FadeInDown.duration(480)} style={styles.brand}>
        <LinearGradient
          colors={gradients.primary}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={styles.logo}
        >
          <AudioLines color={colors.onPrimary} size={24} />
        </LinearGradient>

        <View style={styles.brandText}>
          <AppText variant="title">DoLean</AppText>
          <AppText color={colors.primary} variant="overline">
            VOZ · IDEAS · CLARIDAD
          </AppText>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(100).duration(480)} style={styles.waveWrap}>
        <Waveform animated bars={24} color={colors.primary} height={46} />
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
    gap: 24,
    justifyContent: 'center',
    paddingBottom: 32,
    paddingTop: 16,
  },
  brand: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 13,
    justifyContent: 'center',
  },
  logo: {
    alignItems: 'center',
    borderRadius: radii.lg,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  brandText: {
    gap: 1,
  },
  waveWrap: {
    alignItems: 'center',
  },
  card: {
    gap: 20,
    padding: 22,
  },
  header: {
    gap: 7,
  },
  footer: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingTop: 18,
  },
});
