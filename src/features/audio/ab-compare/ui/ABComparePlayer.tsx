import { Pause, Play } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { formatDuration } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Button, Card, InlineAlert } from '@/shared/ui';

import type { ProtectedAudioSource } from '../../playback';
import { useABPlayback, type ABSide } from '../model/use-ab-playback';

export interface ABSource extends ProtectedAudioSource {
  /** Nombre corto del lado, por ejemplo "Original" o "Corregida". */
  label: string;
}

interface ABComparePlayerProps {
  sourceA: ABSource;
  sourceB: ABSource;
}

const toneBySide: Record<ABSide, { main: string; soft: string; border: string }> = {
  A: { main: colors.primary, soft: colors.primarySoft, border: colors.primary },
  B: { main: colors.success, soft: colors.successSoft, border: colors.successBorder },
};

/**
 * Reproductor de comparación A/B. No conoce versiones ni endpoints: recibe dos fuentes
 * genéricas `{ id, label, download }` y solo garantiza que nunca suenen a la vez.
 */
export function ABComparePlayer({ sourceA, sourceB }: ABComparePlayerProps) {
  const ab = useABPlayback(sourceA, sourceB);
  const activeSource = ab.active === 'A' ? sourceA : sourceB;
  const tone = toneBySide[ab.active];
  const activeLabel = `${ab.active} · ${activeSource.label}`;
  const playLabel = ab.isPlaying
    ? `Pausar ${activeLabel}`
    : ab.isLoading
      ? `Cancelar ${activeLabel}`
      : `Reproducir ${activeLabel}`;

  const renderSegment = (side: ABSide, source: ABSource) => {
    const selected = ab.active === side;
    const sideTone = toneBySide[side];
    const label = `${side} · ${source.label}`;

    return (
      <Pressable
        accessibilityHint={`Escuchar la versión ${source.label.toLowerCase()} desde la misma posición`}
        accessibilityLabel={label}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        key={side}
        onPress={() => ab.select(side)}
        style={({ pressed }) => [
          styles.segment,
          selected && { backgroundColor: sideTone.soft, borderColor: sideTone.border },
          pressed && styles.pressed,
        ]}
      >
        <AppText color={selected ? sideTone.main : colors.textMuted} variant="label">
          {label}
        </AppText>
      </Pressable>
    );
  };

  return (
    <Card style={styles.card} variant="surface">
      <View accessibilityRole="radiogroup" style={styles.segmented}>
        {renderSegment('A', sourceA)}
        {renderSegment('B', sourceB)}
      </View>

      <View style={styles.transport}>
        <Pressable
          accessibilityLabel={playLabel}
          accessibilityRole="button"
          accessibilityState={{ busy: ab.isLoading }}
          hitSlop={6}
          onPress={ab.togglePlay}
          style={({ pressed }) => [
            styles.playButton,
            { backgroundColor: tone.main },
            pressed && styles.pressed,
          ]}
        >
          {ab.isLoading && !ab.isPlaying ? (
            <ActivityIndicator color={colors.onPrimary} size="small" />
          ) : ab.isPlaying ? (
            <Pause color={colors.onPrimary} fill={colors.onPrimary} size={22} />
          ) : (
            <Play color={colors.onPrimary} fill={colors.onPrimary} size={22} />
          )}
        </Pressable>

        <View style={styles.progressBlock}>
          <AppText color={tone.main} variant="bodyStrong">
            {activeLabel}
          </AppText>
          <View
            accessibilityLabel={`Progreso de ${activeLabel}`}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(ab.progress * 100) }}
            style={styles.track}
          >
            <View
              style={[
                styles.fill,
                { backgroundColor: tone.main, width: `${ab.progress * 100}%` },
              ]}
            />
          </View>
          <AppText color={colors.textMuted} variant="mono">
            {formatDuration(ab.currentTime)} / {ab.duration > 0 ? formatDuration(ab.duration) : '--:--'}
          </AppText>
        </View>
      </View>

      {ab.error ? (
        <View style={styles.errorBlock}>
          <InlineAlert message={ab.error} />
          <Button
            label="Reintentar"
            onPress={ab.togglePlay}
            size="sm"
            variant="secondary"
          />
        </View>
      ) : null}

      <AppText color={colors.textMuted} variant="caption">
        Cambia entre A y B mientras suena: la reproducción continúa en el mismo segundo. Nunca
        suenan las dos a la vez.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
    padding: spacing.lg,
  },
  segmented: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
  },
  segment: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: radii.sm,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.sm,
  },
  pressed: {
    opacity: 0.75,
  },
  transport: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
  },
  playButton: {
    alignItems: 'center',
    borderRadius: radii.pill,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  progressBlock: {
    flex: 1,
    gap: spacing.sm,
  },
  track: {
    backgroundColor: colors.track,
    borderRadius: radii.pill,
    height: 6,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: radii.pill,
    height: '100%',
  },
  errorBlock: {
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
});
