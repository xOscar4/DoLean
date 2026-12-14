import { LinearGradient } from 'expo-linear-gradient';
import { Check, Clock, Pause, Wand2, X, type LucideIcon } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import type { CorrectionJobStatus } from '@/entities/correction';
import { colors, gradients, radii, spacing } from '@/shared/theme';
import { AppText, LottieAnimation } from '@/shared/ui';

const ORB = 104;
const STROKE = 6;
const RADIUS = (ORB - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface Visual {
  icon: LucideIcon;
  color: string;
  soft: string;
  spinning: boolean;
}

function getVisual(status: CorrectionJobStatus | null, paused: boolean): Visual {
  if (paused) {
    return { icon: Pause, color: colors.textMuted, soft: colors.glass, spinning: false };
  }

  switch (status) {
    case 'completed':
      return { icon: Check, color: colors.success, soft: colors.successSoft, spinning: false };
    case 'failed':
      return { icon: X, color: colors.danger, soft: colors.dangerSoft, spinning: false };
    case 'processing':
      return { icon: Wand2, color: colors.primary, soft: colors.primarySoft, spinning: true };
    default:
      return { icon: Clock, color: colors.info, soft: colors.infoSoft, spinning: true };
  }
}

interface TrackingHeroProps {
  status: CorrectionJobStatus | null;
  paused: boolean;
  title: string;
  subtitle: string;
  /** Pasos del trabajo y avisos, dentro de la misma tarjeta. */
  children?: ReactNode;
}

/** Estado del trabajo de corrección con un círculo animado (arco que gira mientras procesa). */
export function TrackingHero({ status, paused, title, subtitle, children }: TrackingHeroProps) {
  const visual = getVisual(status, paused);
  const Icon = visual.icon;
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (!visual.spinning) {
      cancelAnimation(rotation);
      rotation.value = 0;
      return;
    }

    rotation.value = 0;
    rotation.value = withRepeat(
      withTiming(360, { duration: 1400, easing: Easing.linear }),
      -1,
      false,
    );
  }, [rotation, visual.spinning]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <LinearGradient
      colors={gradients.hero}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={styles.card}
    >
      <View pointerEvents="none" style={[styles.glow, { backgroundColor: visual.soft }]} />

      {status === 'completed' && !paused ? (
        // Terminada: check con chispas (Lottie, se reproduce una vez).
        <LottieAnimation name="success" size={ORB + 24} style={styles.success} />
      ) : (
        <View style={styles.orbArea}>
          {/* Anillo de fondo + arco que gira (o anillo completo al terminar). */}
          <Animated.View style={[StyleSheet.absoluteFill, spinStyle]}>
            <Svg height={ORB} width={ORB}>
              <Circle
                cx={ORB / 2}
                cy={ORB / 2}
                fill="none"
                r={RADIUS}
                stroke={colors.track}
                strokeWidth={STROKE}
              />
              <Circle
                cx={ORB / 2}
                cy={ORB / 2}
                fill="none"
                r={RADIUS}
                stroke={visual.color}
                strokeDasharray={
                  visual.spinning
                    ? `${CIRCUMFERENCE * 0.28} ${CIRCUMFERENCE}`
                    : `${CIRCUMFERENCE} ${CIRCUMFERENCE}`
                }
                strokeLinecap="round"
                strokeWidth={STROKE}
              />
            </Svg>
          </Animated.View>
          <View style={[styles.orbCenter, { backgroundColor: visual.soft }]}>
            {visual.spinning ? (
              // En cola o procesando: ecualizador animado (Lottie).
              <LottieAnimation name="processing" size={64} />
            ) : (
              <Icon color={visual.color} size={36} />
            )}
          </View>
        </View>
      )}

      <View style={styles.texts}>
        <AppText align="center" variant="title">
          {title}
        </AppText>
        <AppText align="center" color={colors.textSecondary} variant="caption">
          {subtitle}
        </AppText>
      </View>

      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'stretch',
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.xl,
    overflow: 'hidden',
    paddingHorizontal: 18,
    paddingVertical: 24,
  },
  glow: {
    alignSelf: 'center',
    borderRadius: 160,
    height: 260,
    position: 'absolute',
    top: -110,
    width: 260,
  },
  orbArea: {
    alignItems: 'center',
    alignSelf: 'center',
    height: ORB,
    justifyContent: 'center',
    width: ORB,
  },
  orbCenter: {
    alignItems: 'center',
    borderRadius: (ORB - 26) / 2,
    height: ORB - 26,
    justifyContent: 'center',
    width: ORB - 26,
  },
  success: {
    alignSelf: 'center',
    marginVertical: -12,
  },
  texts: {
    gap: spacing.xs,
  },
});
