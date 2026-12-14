import { LinearGradient } from 'expo-linear-gradient';
import { Mic, Square } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { colors, gradients } from '@/shared/theme';

const RECORDING_GRADIENT = [colors.danger, colors.dangerStrong] as const;
const RING_STROKE = 3;
/** Separación entre el botón y el anillo de progreso. */
const RING_GAP = 6;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface MicButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  /** Rojo con icono de detener y pulso rápido. */
  recording?: boolean;
  /** Anillo que "respira" alrededor del botón para invitar a tocarlo. */
  pulsing?: boolean;
  disabled?: boolean;
  /**
   * Progreso 0–1 dibujado como anillo alrededor del botón (p. ej. tiempo grabado sobre el
   * máximo). Sin valor no se dibuja el anillo.
   */
  progress?: number | null;
}

/** Botón circular de micrófono con degradado, sombra y anillo animado. */
export function MicButton({
  onPress,
  accessibilityLabel,
  size = 84,
  recording = false,
  pulsing = true,
  disabled = false,
  progress = null,
}: MicButtonProps) {
  const pulse = useSharedValue(0);
  const ringProgress = useSharedValue(0);
  const showRing = progress !== null;
  // Con anillo no se usa el pulso: el anillo ya indica que está grabando.
  const animate = (pulsing || recording) && !showRing;
  const ringSize = size + (RING_GAP + RING_STROKE) * 2;
  const ringRadius = (ringSize - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * ringRadius;

  useEffect(() => {
    const ratio = progress === null ? 0 : Math.max(0, Math.min(1, progress));
    // Transición lineal entre dos lecturas del temporizador: el anillo avanza sin saltos.
    ringProgress.value = withTiming(ratio, { duration: 250, easing: Easing.linear });
  }, [progress, ringProgress]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - ringProgress.value),
  }));

  useEffect(() => {
    if (!animate) {
      cancelAnimation(pulse);
      pulse.value = 0;
      return;
    }

    pulse.value = 0;
    pulse.value = withRepeat(
      withTiming(1, { duration: recording ? 1100 : 2000, easing: Easing.out(Easing.quad) }),
      -1,
      false,
    );
  }, [animate, pulse, recording]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: (recording ? 0.55 : 0.4) * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.6 }],
  }));

  const round = { borderRadius: size / 2, height: size, width: size };

  const areaSize = Math.max(size + 16, ringSize);
  const ringCenter = ringSize / 2;

  return (
    <View style={[styles.area, { height: areaSize, width: areaSize }]}>
      {showRing ? (
        <Svg height={ringSize} pointerEvents="none" style={styles.ring} width={ringSize}>
          <Circle
            cx={ringCenter}
            cy={ringCenter}
            fill="none"
            r={ringRadius}
            stroke={colors.track}
            strokeWidth={RING_STROKE}
          />
          <AnimatedCircle
            animatedProps={ringProps}
            cx={ringCenter}
            cy={ringCenter}
            fill="none"
            origin={`${ringCenter}, ${ringCenter}`}
            r={ringRadius}
            rotation={-90}
            stroke={recording ? colors.danger : colors.primary}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeLinecap="round"
            strokeWidth={RING_STROKE}
          />
        </Svg>
      ) : null}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulse,
          round,
          { backgroundColor: recording ? colors.danger : colors.primary },
          pulseStyle,
        ]}
      />
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        disabled={disabled}
        hitSlop={8}
        onPress={onPress}
        style={({ pressed }) => [styles.shadow, round, pressed && styles.pressed]}
      >
        <LinearGradient
          colors={recording ? RECORDING_GRADIENT : gradients.primary}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={[styles.button, round]}
        >
          {recording ? (
            <Square color={colors.white} fill={colors.white} size={size * 0.33} />
          ) : (
            <Mic color={colors.onPrimary} size={size * 0.45} />
          )}
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
  },
  ring: {
    position: 'absolute',
  },
  shadow: {
    elevation: 6,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.95 }],
  },
});
