import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/shared/theme';

interface WaveformProps {
  bars?: number;
  height?: number;
  color?: string;
  animated?: boolean;
  barWidth?: number;
  gap?: number;
  /** Ocupa todo el ancho disponible repartiendo las barras (ignora `gap`). */
  stretch?: boolean;
  style?: StyleProp<ViewStyle>;
}

function getRatio(index: number): number {
  return 0.28 + ((index * 7) % 17) / 24;
}

interface WaveBarProps {
  index: number;
  ratio: number;
  height: number;
  width: number;
  color: string;
  animated: boolean;
}

function WaveBar({ index, ratio, height, width, color, animated }: WaveBarProps) {
  const progress = useSharedValue(ratio);

  useEffect(() => {
    if (!animated) {
      progress.set(withTiming(ratio, { duration: 260 }));
      return;
    }

    const peak = Math.min(0.98, ratio + 0.34);
    const duration = 620 + (index % 4) * 140;

    progress.set(
      withRepeat(
        withTiming(peak, {
          duration,
          easing: Easing.inOut(Easing.quad),
        }),
        -1,
        true,
      ),
    );

    return () => cancelAnimation(progress);
  }, [animated, index, progress, ratio]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: Math.max(3, height * progress.value),
  }));

  return (
    <Animated.View
      style={[
        styles.bar,
        { backgroundColor: color, borderRadius: width / 2, width },
        animatedStyle,
      ]}
    />
  );
}

export function Waveform({
  bars = 22,
  height = 64,
  color = colors.primary,
  animated = true,
  barWidth = 4,
  gap = 4,
  stretch = false,
  style,
}: WaveformProps) {
  return (
    <View
      style={[
        styles.container,
        stretch ? styles.stretch : { gap },
        { height },
        style,
      ]}
    >
      {Array.from({ length: bars }, (_, index) => (
        <WaveBar
          animated={animated}
          color={color}
          height={height}
          index={index}
          key={index}
          ratio={getRatio(index)}
          width={barWidth}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  stretch: {
    alignSelf: 'stretch',
    justifyContent: 'space-between',
  },
  bar: {
    opacity: 0.92,
  },
});
