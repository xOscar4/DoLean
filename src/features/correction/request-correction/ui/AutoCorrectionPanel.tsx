import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAnalysisKeyQuery } from '@/entities/audio';
import type { AutoCorrection } from '@/entities/correction';
import { getErrorMessage } from '@/shared/api';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, InlineAlert, SegmentedControl, type SegmentedOption } from '@/shared/ui';

type AutoScaleChoice = 'detected' | 'chromatic';

const SCALE_OPTIONS = [
  { value: 'detected', label: 'Tonalidad detectada' },
  { value: 'chromatic', label: 'Cromática' },
] as const satisfies readonly SegmentedOption<AutoScaleChoice>[];

const MIN_SHIFT_OPTIONS = [
  { value: '5', label: '±5 ¢' },
  { value: '10', label: '±10 ¢' },
  { value: '20', label: '±20 ¢' },
] as const satisfies readonly SegmentedOption<string>[];

interface AutoCorrectionPanelProps {
  analysisId: string;
  value: AutoCorrection;
  onChange: (value: AutoCorrection) => void;
  disabled?: boolean;
}

/**
 * Modo automático: el servidor elige el objetivo de cada nota según la escala.
 * La vista previa usa `GET /analyses/{id}/key` con la misma regla que aplica el backend
 * al corregir: solo se tocan las notas cuyo desplazamiento es >= `min_shift_cents`.
 */
export function AutoCorrectionPanel({
  analysisId,
  value,
  onChange,
  disabled,
}: AutoCorrectionPanelProps) {
  const scale: AutoScaleChoice = value.scale === 'chromatic' ? 'chromatic' : 'detected';
  const keyQuery = useAnalysisKeyQuery(analysisId, { scale });
  const key = keyQuery.data;
  const toCorrect = key
    ? key.suggestions.filter((item) => Math.abs(item.shiftCents) >= value.minShiftCents).length
    : null;

  return (
    <View style={styles.panel}>
      <View style={styles.row}>
        <AppText variant="bodyStrong">Escala objetivo</AppText>
        <SegmentedControl
          accessibilityLabel="Escala objetivo"
          disabled={disabled}
          onChange={(next) => onChange({ ...value, scale: next, tonic: undefined, mode: undefined })}
          options={SCALE_OPTIONS}
          value={scale}
        />
        <AppText color={colors.textMuted} variant="caption">
          {scale === 'detected'
            ? 'Cada nota va a la nota más cercana de la tonalidad detectada.'
            : 'Cada nota va al semitono temperado más cercano, sin tener en cuenta la tonalidad.'}
        </AppText>
      </View>

      <View style={styles.row}>
        <AppText variant="bodyStrong">Tolerancia</AppText>
        <SegmentedControl
          accessibilityLabel="Tolerancia mínima"
          disabled={disabled}
          onChange={(next) => onChange({ ...value, minShiftCents: Number(next) })}
          options={MIN_SHIFT_OPTIONS}
          value={String(value.minShiftCents)}
        />
        <AppText color={colors.textMuted} variant="caption">
          No se tocan las notas que ya están dentro de este margen.
        </AppText>
      </View>

      <View style={styles.preview}>
        {keyQuery.isPending ? (
          <View style={styles.previewRow}>
            <ActivityIndicator color={colors.info} size="small" />
            <AppText color={colors.textMuted} variant="caption">
              Calculando la vista previa...
            </AppText>
          </View>
        ) : keyQuery.isError ? (
          <InlineAlert
            message={`No pudimos obtener la vista previa. ${getErrorMessage(keyQuery.error)}`}
            tone="warning"
          />
        ) : key ? (
          <>
            {scale === 'detected' ? (
              <AppText variant="body">
                {key.used
                  ? `Tonalidad: ${key.used.label} (${Math.round(Math.max(0, key.used.confidence) * 100)} %)`
                  : 'Sin tonalidad concluyente: se usará la escala cromática.'}
              </AppText>
            ) : null}
            <AppText variant="bodyStrong">
              {toCorrect === 0
                ? 'Ninguna nota necesita corrección con esta configuración.'
                : `Se corregirán ${toCorrect} de ${key.suggestions.length} notas.`}
            </AppText>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.lg,
  },
  row: {
    gap: spacing.sm,
  },
  preview: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: spacing.xs,
    padding: 12,
  },
  previewRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
