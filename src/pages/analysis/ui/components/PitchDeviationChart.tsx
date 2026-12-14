import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  G,
  Line,
  Polyline,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import { IN_TUNE_CENTS, type PitchPoint } from '@/entities/audio';
import { formatDuration } from '@/shared/lib';
import { colors, layout, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

interface PitchDeviationChartProps {
  points: PitchPoint[];
  durationSeconds: number;
  height?: number;
}

const PADDING = { top: 14, right: 10, bottom: 24, left: 36 };
const MAX_CENTS = 50;
const GRID_STEPS = [50, 25, 0, -25, -50];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function PitchDeviationChart({
  points,
  durationSeconds,
  height = 190,
}: PitchDeviationChartProps) {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Ancho real del contenido: en horizontal se descuentan los márgenes del notch y el ancho
  // máximo de la pantalla; si no, el gráfico se saldría de su tarjeta.
  const availableWidth = Math.min(windowWidth - insets.left - insets.right, layout.maxContentWidth);
  const chartWidth = Math.max(240, Math.min(availableWidth - 76, 640));
  const innerWidth = chartWidth - PADDING.left - PADDING.right;
  const innerHeight = height - PADDING.top - PADDING.bottom;

  const totalDuration =
    durationSeconds > 0
      ? durationSeconds
      : Math.max(0.01, ...points.map((point) => point.time));

  const xFor = (time: number) =>
    PADDING.left + clamp(time / totalDuration, 0, 1) * innerWidth;
  const yFor = (cents: number) =>
    PADDING.top + ((MAX_CENTS - clamp(cents, -MAX_CENTS, MAX_CENTS)) / (MAX_CENTS * 2)) * innerHeight;

  const bandTop = yFor(IN_TUNE_CENTS);
  const bandBottom = yFor(-IN_TUNE_CENTS);
  const polyline = points.map((point) => `${xFor(point.time)},${yFor(point.cents)}`).join(' ');

  if (points.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <AppText align="center" color={colors.textMuted} variant="caption">
          El análisis no devolvió desviaciones de afinación para graficar.
        </AppText>
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={`Gráfica de desviación de afinación con ${points.length} puntos a lo largo de ${formatDuration(totalDuration)}`}
      accessibilityRole="image"
      style={styles.container}
    >
      <Svg height={height} width={chartWidth}>
        <Rect
          fill={colors.successSoft}
          height={Math.max(0, bandBottom - bandTop)}
          rx={4}
          width={innerWidth}
          x={PADDING.left}
          y={bandTop}
        />

        {GRID_STEPS.map((step) => {
          const y = yFor(step);

          return (
            <G key={step}>
              <Line
                stroke={step === 0 ? colors.borderStrong : colors.border}
                strokeDasharray={step === 0 ? undefined : '3 5'}
                strokeWidth={1}
                x1={PADDING.left}
                x2={chartWidth - PADDING.right}
                y1={y}
                y2={y}
              />
              <SvgText
                fill={colors.textFaint}
                fontSize={9}
                textAnchor="end"
                x={PADDING.left - 6}
                y={y + 3}
              >
                {step > 0 ? `+${step}` : step}
              </SvgText>
            </G>
          );
        })}

        <Polyline
          fill="none"
          points={polyline}
          stroke={colors.info}
          strokeLinejoin="round"
          strokeWidth={1.8}
        />

        {points.map((point, index) => (
          <Circle
            cx={xFor(point.time)}
            cy={yFor(point.cents)}
            fill={Math.abs(point.cents) <= IN_TUNE_CENTS ? colors.success : colors.primary}
            key={`${point.time}-${index}`}
            r={2.3}
          />
        ))}

        <SvgText
          fill={colors.textFaint}
          fontSize={9}
          textAnchor="start"
          x={PADDING.left}
          y={height - 7}
        >
          0:00
        </SvgText>
        <SvgText
          fill={colors.textFaint}
          fontSize={9}
          textAnchor="end"
          x={chartWidth - PADDING.right}
          y={height - 7}
        >
          {formatDuration(totalDuration)}
        </SvgText>
      </Svg>

      <View style={styles.legend}>
        <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
        <AppText color={colors.textMuted} variant="caption">
          Dentro de ±{IN_TUNE_CENTS} ¢
        </AppText>
        <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
        <AppText color={colors.textMuted} variant="caption">
          Desviación audible
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  legend: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  legendDot: {
    borderRadius: 3,
    height: 6,
    marginLeft: 4,
    width: 6,
  },
});
