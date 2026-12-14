import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radii, spacing } from '@/shared/theme';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Bloque gris que "late" mientras carga el contenido real. Reserva el espacio del contenido
 * para que la pantalla no salte al llegar los datos (Reanimated respeta "reducir movimiento").
 */
export function Skeleton({ width = '100%', height = 14, radius = radii.sm, style }: SkeletonProps) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [pulse]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 0.45 + pulse.value * 0.4,
  }));

  return (
    <Animated.View
      style={[styles.block, { borderRadius: radius, height, width }, animatedStyle, style]}
    />
  );
}

interface SkeletonListProps {
  /** Número de tarjetas de ejemplo. */
  count?: number;
  /** Mensaje para lectores de pantalla. */
  label?: string;
}

/** Lista de tarjetas esqueleto (icono, título y dos líneas), con la forma de las tarjetas reales. */
export function SkeletonList({ count = 3, label = 'Cargando…' }: SkeletonListProps) {
  return (
    <View accessibilityLabel={label} accessibilityRole="progressbar" style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.card}>
          <Skeleton height={48} radius={radii.lg} width={48} />
          <View style={styles.lines}>
            <Skeleton height={16} width="55%" />
            <Skeleton height={12} width="85%" />
            <Skeleton height={12} width="35%" />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.surfaceElevated,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.lg,
    padding: 14,
  },
  lines: {
    flex: 1,
    gap: spacing.sm,
  },
});
