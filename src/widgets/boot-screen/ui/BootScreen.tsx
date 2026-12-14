import { LinearGradient } from 'expo-linear-gradient';
import { AudioLines } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import { colors, gradients, radii, spacing } from '@/shared/theme';
import { AppText, Screen, Waveform } from '@/shared/ui';

export function BootScreen() {
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} padded>
      <View style={styles.container}>
        <Animated.View entering={FadeIn.duration(400)} style={styles.logoWrap}>
          <LinearGradient
            colors={gradients.primary}
            end={{ x: 1, y: 1 }}
            start={{ x: 0, y: 0 }}
            style={styles.logo}
          >
            <AudioLines color={colors.onPrimary} size={32} />
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(120).duration(450)} style={styles.textBlock}>
          {/* Se muestra mientras cargan las fuentes: usa la del sistema, no Poppins. */}
          <AppText align="center" style={styles.systemTitle} variant="display">
            DoLean
          </AppText>
          <AppText align="center" color={colors.textMuted} variant="body">
            Tu estudio de audio, siempre contigo.
          </AppText>
        </Animated.View>

        <Animated.View entering={FadeIn.delay(240).duration(500)} style={styles.wave}>
          <Waveform animated bars={18} color={colors.primary} height={54} />
        </Animated.View>

        <ActivityIndicator color={colors.primary} style={styles.spinner} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  systemTitle: {
    fontFamily: undefined,
    fontWeight: '700',
  },
  container: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.xxl,
    justifyContent: 'center',
  },
  logoWrap: {
    borderRadius: radii.xl,
    shadowColor: colors.primaryStrong,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
  },
  logo: {
    alignItems: 'center',
    borderRadius: radii.xl,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },
  textBlock: {
    gap: spacing.sm,
  },
  wave: {
    marginTop: 6,
  },
  spinner: {
    marginTop: 8,
  },
});
