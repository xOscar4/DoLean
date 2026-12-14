import { StyleSheet, View } from 'react-native';

import type { CorrectionSettings } from '@/entities/correction';
import { colors, spacing } from '@/shared/theme';
import { AppText, SegmentedControl, type SegmentedOption } from '@/shared/ui';

/**
 * Cada opción es un valor concreto del contrato (`strength`, `transition_ms`,
 * `retune_speed_ms`, `humanize`). Se usan pocos valores con nombre en lugar de un
 * deslizador continuo: son más fáciles de entender y no requieren dependencias nativas.
 */
const STRENGTH_OPTIONS = [
  { value: '0.5', label: '50 %' },
  { value: '0.75', label: '75 %' },
  { value: '1', label: '100 %' },
] as const satisfies readonly SegmentedOption<string>[];

const TRANSITION_OPTIONS = [
  { value: '30', label: 'Rápida' },
  { value: '60', label: 'Normal' },
  { value: '120', label: 'Suave' },
] as const satisfies readonly SegmentedOption<string>[];

const RETUNE_OPTIONS = [
  { value: 'natural', label: 'Natural' },
  { value: '200', label: 'Media' },
  { value: '20', label: 'Auto-Tune' },
] as const satisfies readonly SegmentedOption<string>[];

const HUMANIZE_OPTIONS = [
  { value: '0', label: 'No' },
  { value: '0.5', label: 'Algo' },
  { value: '1', label: 'Mucho' },
] as const satisfies readonly SegmentedOption<string>[];

const RETUNE_HINTS: Record<string, string> = {
  natural: 'Desplaza cada nota entera: conserva el vibrato y la expresión.',
  '200': 'Corrige la deriva lenta dentro de la nota y conserva el vibrato.',
  '20': 'Aplana la nota por completo: efecto robótico tipo Auto-Tune.',
};

interface SettingRowProps {
  title: string;
  hint: string;
  children: React.ReactNode;
}

function SettingRow({ title, hint, children }: SettingRowProps) {
  return (
    <View style={styles.row}>
      <AppText variant="bodyStrong">{title}</AppText>
      {children}
      <AppText color={colors.textMuted} variant="caption">
        {hint}
      </AppText>
    </View>
  );
}

interface CorrectionSettingsPanelProps {
  value: CorrectionSettings;
  onChange: (value: CorrectionSettings) => void;
  disabled?: boolean;
}

export function CorrectionSettingsPanel({ value, onChange, disabled }: CorrectionSettingsPanelProps) {
  const retuneKey = value.retuneSpeedMs === null ? 'natural' : String(value.retuneSpeedMs);

  return (
    <View style={styles.panel}>
      <SettingRow
        hint="Menos del 100 % conserva parte de la desviación original."
        title="Intensidad"
      >
        <SegmentedControl
          accessibilityLabel="Intensidad de la corrección"
          disabled={disabled}
          onChange={(next) => onChange({ ...value, strength: Number(next) })}
          options={STRENGTH_OPTIONS}
          value={String(value.strength)}
        />
      </SettingRow>

      <SettingRow hint="Duración del paso suave entre notas corregidas." title="Transición">
        <SegmentedControl
          accessibilityLabel="Transición entre notas"
          disabled={disabled}
          onChange={(next) => onChange({ ...value, transitionMs: Number(next) })}
          options={TRANSITION_OPTIONS}
          value={String(value.transitionMs)}
        />
      </SettingRow>

      <SettingRow hint={RETUNE_HINTS[retuneKey] ?? ''} title="Velocidad de corrección">
        <SegmentedControl
          accessibilityLabel="Velocidad de corrección"
          disabled={disabled}
          onChange={(next) =>
            onChange({ ...value, retuneSpeedMs: next === 'natural' ? null : Number(next) })
          }
          options={RETUNE_OPTIONS}
          value={retuneKey}
        />
      </SettingRow>

      <SettingRow
        hint="Corrige menos los desvíos pequeños para un resultado más humano."
        title="Humanizar"
      >
        <SegmentedControl
          accessibilityLabel="Humanizar"
          disabled={disabled}
          onChange={(next) => onChange({ ...value, humanize: Number(next) })}
          options={HUMANIZE_OPTIONS}
          value={String(value.humanize)}
        />
      </SettingRow>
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
});
