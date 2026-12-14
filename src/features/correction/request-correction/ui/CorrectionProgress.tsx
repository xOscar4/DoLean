import { Check, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import type { CorrectionJobStatus } from '@/entities/correction';
import { colors, spacing } from '@/shared/theme';
import { AppText, InlineAlert } from '@/shared/ui';

type StepState = 'idle' | 'active' | 'done' | 'failed';

interface CorrectionProgressProps {
  /** null cuando aún no hay respuesta del servidor sobre el trabajo. */
  status: CorrectionJobStatus | null;
  errorMessage?: string | null;
  /** false cuando el seguimiento está en pausa: no se muestra el indicador animado. */
  live?: boolean;
}

const DOT = 28;

interface StepProps {
  label: string;
  state: StepState;
  live: boolean;
  index: number;
}

function Step({ label, state, live, index }: StepProps) {
  const pulse = useSharedValue(0);
  const animate = state === 'active' && live;

  useEffect(() => {
    if (!animate) {
      cancelAnimation(pulse);
      pulse.value = 0;
      return;
    }

    pulse.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad) }),
      -1,
      false,
    );
  }, [animate, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.8 }],
  }));

  return (
    <View style={styles.step}>
      <View style={styles.dotArea}>
        {animate ? <Animated.View style={[styles.pulse, pulseStyle]} /> : null}
        <View
          style={[
            styles.dot,
            state === 'done' && styles.dotDone,
            state === 'active' && styles.dotActive,
            state === 'failed' && styles.dotFailed,
          ]}
        >
          {state === 'done' ? <Check color={colors.background} size={15} /> : null}
          {state === 'failed' ? <X color={colors.background} size={15} /> : null}
          {state === 'active' || state === 'idle' ? (
            <AppText
              color={state === 'active' ? colors.info : colors.textMuted}
              variant="label"
            >
              {index + 1}
            </AppText>
          ) : null}
        </View>
      </View>
      <AppText
        align="center"
        color={
          state === 'failed'
            ? colors.danger
            : state === 'idle'
              ? colors.textMuted
              : colors.text
        }
        variant={state === 'idle' ? 'caption' : 'label'}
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

/** Pasos En cola → Procesando → Completado/Falló, en horizontal y unidos por una línea. */
export function CorrectionProgress({ status, errorMessage, live = true }: CorrectionProgressProps) {
  const steps = getSteps(status);
  const labels = ['En cola', 'Procesando', status === 'failed' ? 'Falló' : 'Listo'];

  return (
    <View accessibilityLiveRegion="polite" style={styles.container}>
      <View style={styles.row}>
        {/* Línea de fondo y tramo completado entre los centros del primer y último paso. */}
        <View style={styles.track} />
        <View
          style={[
            styles.trackFill,
            {
              width:
                steps[2] !== 'idle' ? '66.6%' : steps[1] !== 'idle' ? '33.3%' : '0%',
              backgroundColor: steps[2] === 'failed' ? colors.danger : colors.success,
            },
          ]}
        />
        {steps.map((state, index) => (
          <Step index={index} key={labels[index]} label={labels[index]} live={live} state={state} />
        ))}
      </View>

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
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
  },
  track: {
    backgroundColor: colors.border,
    height: 2,
    left: '16.6%',
    position: 'absolute',
    right: '16.6%',
    top: DOT / 2 + 3,
  },
  trackFill: {
    height: 2,
    left: '16.6%',
    position: 'absolute',
    top: DOT / 2 + 3,
  },
  step: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm,
  },
  dotArea: {
    alignItems: 'center',
    height: DOT + 6,
    justifyContent: 'center',
    width: DOT + 6,
  },
  pulse: {
    backgroundColor: colors.info,
    borderRadius: DOT / 2,
    height: DOT,
    position: 'absolute',
    width: DOT,
  },
  dot: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.borderStrong,
    borderRadius: DOT / 2,
    borderWidth: 1.5,
    height: DOT,
    justifyContent: 'center',
    width: DOT,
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
