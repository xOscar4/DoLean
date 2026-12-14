import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { colors } from '@/shared/theme';

import { AppText } from './text';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ScoreRingProps {
  /** Puntuación 0–100; `null` muestra un guion y el anillo vacío. */
  value: number | null;
  color: string;
  size?: number;
  strokeWidth?: number;
  caption?: string;
}

/** Anillo de progreso que se llena con una animación hasta `value` (0–100). */
export function ScoreRing({
  value,
  color,
  size = 92,
  strokeWidth = 9,
  caption = 'de 100',
}: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(0);
  const ratio = value === null ? 0 : Math.max(0, Math.min(1, value / 100));

  useEffect(() => {
    progress.value = withTiming(ratio, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [progress, ratio]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  const center = size / 2;

  return (
    <View
      accessibilityLabel={value === null ? 'Sin puntuación' : `${Math.round(value)} de 100`}
      style={[styles.ring, { height: size, width: size }]}
    >
      <Svg height={size} width={size}>
        <Circle
          cx={center}
          cy={center}
          fill="none"
          r={radius}
          stroke={colors.track}
          strokeWidth={strokeWidth}
        />
        <AnimatedCircle
          animatedProps={animatedProps}
          cx={center}
          cy={center}
          fill="none"
          origin={`${center}, ${center}`}
          r={radius}
          rotation={-90}
          stroke={color}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeLinecap="round"
          strokeWidth={strokeWidth}
        />
      </Svg>
      <View style={styles.center}>
        <AppText style={{ color }} variant="title">
          {value === null ? '—' : Math.round(value)}
        </AppText>
        <AppText color={colors.textMuted} variant="caption">
          {caption}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    position: 'absolute',
  },
});
