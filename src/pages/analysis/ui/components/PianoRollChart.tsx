import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';

import {
  getDeviationTone,
  midiToNoteName,
  type NoteSegment,
} from '@/entities/audio';
import { formatDuration } from '@/shared/lib';
import { colors, layout, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

interface PianoRollChartProps {
  notes: NoteSegment[];
  durationSeconds: number;
  maxNotes?: number;
  height?: number;
}

const PADDING = { top: 12, right: 10, bottom: 24, left: 40 };

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function noteFill(note: NoteSegment): string {
  const tone = getDeviationTone(note.deviationCents);

  if (tone === 'success') {
    return colors.success;
  }

  if (tone === 'warning') {
    return colors.warning;
  }

  if (tone === 'danger') {
    return colors.danger;
  }

  return colors.primary;
}

export function PianoRollChart({
  notes,
  durationSeconds,
  maxNotes = 160,
  height = 210,
}: PianoRollChartProps) {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Ancho real del contenido: en horizontal se descuentan los márgenes del notch y el ancho
  // máximo de la pantalla; si no, el gráfico se saldría de su tarjeta.
  const availableWidth = Math.min(windowWidth - insets.left - insets.right, layout.maxContentWidth);
  const chartWidth = Math.max(240, Math.min(availableWidth - 76, 640));
  const innerWidth = chartWidth - PADDING.left - PADDING.right;
  const innerHeight = height - PADDING.top - PADDING.bottom;

  const usableNotes = notes
    .filter(
      (note) =>
        note.detectedMidi !== null &&
        Number.isFinite(note.detectedMidi) &&
        note.endTime > note.startTime,
    )
    .sort((left, right) => left.startTime - right.startTime)
    .slice(0, maxNotes);

  const totalDuration =
    durationSeconds > 0
      ? durationSeconds
      : Math.max(0.01, ...usableNotes.map((note) => note.endTime));

  if (usableNotes.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <AppText align="center" color={colors.textMuted} variant="caption">
          No se detectaron notas con altura definida en esta grabación.
        </AppText>
      </View>
    );
  }

  const midiValues = usableNotes.map((note) => note.detectedMidi as number);
  const rawMin = Math.floor(Math.min(...midiValues));
  const rawMax = Math.ceil(Math.max(...midiValues));
  const span = Math.max(12, rawMax - rawMin + 1);
  const center = (rawMin + rawMax) / 2;
  const minMidi = Math.floor(center - span / 2);
  const maxMidi = minMidi + span;
  const rowHeight = innerHeight / (maxMidi - minMidi + 1);

  const xFor = (time: number) =>
    PADDING.left + clamp(time / totalDuration, 0, 1) * innerWidth;
  const yFor = (midi: number) =>
    PADDING.top + (maxMidi - clamp(midi, minMidi, maxMidi) + 0.5) * rowHeight;

  const octaveLines: number[] = [];

  for (let midi = Math.ceil(minMidi / 12) * 12; midi <= maxMidi; midi += 12) {
    octaveLines.push(midi);
  }

  const barHeight = Math.max(3, rowHeight - 1.4);

  return (
    <View
      accessibilityLabel={`Piano-roll de solo lectura con ${usableNotes.length} notas detectadas`}
      accessibilityRole="image"
      style={styles.container}
    >
      <Svg height={height} width={chartWidth}>
        {octaveLines.map((midi) => {
          const y = yFor(midi);

          return (
            <G key={midi}>
              <Line
                stroke={colors.border}
                strokeWidth={1}
                x1={PADDING.left}
                x2={chartWidth - PADDING.right}
                y1={y}
                y2={y}
              />
              <SvgText
                fill={colors.textFaint}
                fontSize={8.5}
                textAnchor="end"
                x={PADDING.left - 6}
                y={y + 3}
              >
                {midiToNoteName(midi)}
              </SvgText>
            </G>
          );
        })}

        {usableNotes.map((note) => {
          const startX = xFor(note.startTime);
          const endX = xFor(note.endTime);
          const barWidth = Math.max(2.5, endX - startX);

          return (
            <Rect
              fill={noteFill(note)}
              height={barHeight}
              key={note.id}
              opacity={0.88}
              rx={2}
              width={barWidth}
              x={startX}
              y={yFor(note.detectedMidi as number) - barHeight / 2}
            />
          );
        })}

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
          Afinada
        </AppText>
        <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
        <AppText color={colors.textMuted} variant="caption">
          Alta
        </AppText>
        <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
        <AppText color={colors.textMuted} variant="caption">
          Baja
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
