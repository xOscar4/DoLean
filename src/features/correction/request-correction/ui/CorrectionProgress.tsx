import { Check, X } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { CorrectionJobStatus } from '@/entities/correction';
import { colors } from '@/shared/theme';
import { AppText, InlineAlert } from '@/shared/ui';

type StepState = 'idle' | 'active' | 'done' | 'failed';

interface CorrectionProgressProps {
  /** null cuando aún no hay respuesta del servidor sobre el trabajo. */
  status: CorrectionJobStatus | null;
  errorMessage?: string | null;
  /** false cuando el seguimiento está en pausa: no se muestra el indicador animado. */
  live?: boolean;
}

interface StepProps {
  label: string;
  state: StepState;
  live: boolean;
}

function Step({ label, state, live }: StepProps) {
  const highlighted = state !== 'idle';

  return (
    <View style={styles.step}>
      <View
        style={[
          styles.dot,
          state === 'done' ? styles.dotDone : null,
          state === 'active' ? styles.dotActive : null,
          state === 'failed' ? styles.dotFailed : null,
        ]}
      >
        {state === 'done' ? <Check color={colors.background} size={11} /> : null}
        {state === 'failed' ? <X color={colors.background} size={11} /> : null}
        {state === 'active' && live ? <ActivityIndicator color={colors.info} size={9} /> : null}
      </View>
      <AppText
        color={state === 'failed' ? colors.danger : highlighted ? colors.text : colors.textMuted}
        variant={highlighted ? 'bodyStrong' : 'body'}
      >
        {label}
      </AppText>
    </View>
  );
}

function getSteps(status: CorrectionJobStatus | null): [StepState, StepState, StepState] {
  switch (status) {
    case 'pending':
      return ['active', 'idle', 'idle'];
    case 'processing':
      return ['done', 'active', 'idle'];
    case 'completed':
      return ['done', 'done', 'done'];
    case 'failed':
      return ['done', 'done', 'failed'];
    default:
      return ['idle', 'idle', 'idle'];
  }
}

/** Pasos En cola → Procesando → Completado/Falló de un trabajo de corrección. */
export function CorrectionProgress({ status, errorMessage, live = true }: CorrectionProgressProps) {
  const [queued, processing, result] = getSteps(status);

  return (
    <View accessibilityLiveRegion="polite" style={styles.container}>
      <Step label="En cola" live={live} state={queued} />
      <Step label="Procesando" live={live} state={processing} />
      <Step label={status === 'failed' ? 'Falló' : 'Completado'} live={live} state={result} />

      {status === 'failed' ? (
        <InlineAlert
          message={errorMessage ?? 'El servidor no indicó el motivo del fallo.'}
          tone="danger"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 11,
  },
  step: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  dot: {
    alignItems: 'center',
    borderColor: colors.borderStrong,
    borderRadius: 9,
    borderWidth: 1,
    height: 18,
    justifyContent: 'center',
    width: 18,
  },
  dotDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  dotActive: {
    backgroundColor: colors.infoSoft,
    borderColor: colors.info,
  },
  dotFailed: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
});
