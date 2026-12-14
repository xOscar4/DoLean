import { LinearGradient } from 'expo-linear-gradient';
import { Music2, Target } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { getScoreColor } from '@/entities/progress';
import { colors, gradients, radii, spacing } from '@/shared/theme';
import { AppText, ScoreRing } from '@/shared/ui';

interface CorrectionHeroProps {
  fileName: string | null;
  score: number | null;
  keyLabel: string | null;
  noteCount: number;
  outOfTuneCount: number;
}

/** Cabecera de la corrección: de qué grabación se parte y cuánto hay por corregir. */
export function CorrectionHero({
  fileName,
  score,
  keyLabel,
  noteCount,
  outOfTuneCount,
}: CorrectionHeroProps) {
  return (
    <LinearGradient
      colors={gradients.hero}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={styles.card}
    >
      <View pointerEvents="none" style={styles.glow} />

      <View style={styles.row}>
        <ScoreRing
          caption="actual"
          color={score !== null ? getScoreColor(score) : colors.textMuted}
          size={78}
          strokeWidth={8}
          value={score}
        />
        <View style={styles.text}>
          <AppText color={colors.primary} variant="overline">
            CORRIGE TU AFINACIÓN
          </AppText>
          <AppText numberOfLines={2} variant="subtitle">
            {fileName ?? 'Tu grabación'}
          </AppText>
          <AppText color={colors.textSecondary} variant="caption">
            Crearemos una versión nueva; tu original no se modifica.
          </AppText>
        </View>
      </View>

      <View style={styles.chips}>
        <View style={[styles.chip, outOfTuneCount > 0 && styles.chipWarning]}>
          <Target color={outOfTuneCount > 0 ? colors.warning : colors.success} size={13} />
          <AppText color={colors.text} variant="caption">
            {outOfTuneCount > 0
              ? `${outOfTuneCount} ${outOfTuneCount === 1 ? 'nota desafinada' : 'notas desafinadas'}`
              : 'Todo afinado'}
          </AppText>
        </View>
        <View style={styles.chip}>
          <Music2 color={colors.textSecondary} size={13} />
          <AppText color={colors.textSecondary} variant="caption">
            {noteCount} {noteCount === 1 ? 'nota' : 'notas'}
          </AppText>
        </View>
        {keyLabel ? (
          <View style={styles.chip}>
            <Music2 color={colors.textSecondary} size={13} />
            <AppText color={colors.textSecondary} variant="caption">
              {keyLabel}
            </AppText>
          </View>
        ) : null}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.lg,
    overflow: 'hidden',
    padding: 16,
  },
  glow: {
    backgroundColor: colors.primaryGlow,
    borderRadius: 150,
    height: 220,
    position: 'absolute',
    right: -70,
    top: -110,
    width: 220,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
  },
  text: {
    flex: 1,
    gap: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipWarning: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningBorder,
  },
});
