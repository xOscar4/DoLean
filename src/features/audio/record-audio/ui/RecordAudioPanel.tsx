import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Pause, Play, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { SelectedAudioFile } from '@/entities/audio';
import { formatBytes, formatDuration } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  InlineAlert,
  LoadingState,
  MicButton,
  Waveform,
} from '@/shared/ui';

import { useAudioRecorder } from '../model/use-audio-recorder';

interface RecordAudioPanelProps {
  onComplete: (file: SelectedAudioFile) => void;
}

export function RecordAudioPanel({ onComplete }: RecordAudioPanelProps) {
  const recorder = useAudioRecorder();
  const previewPlayer = useAudioPlayer(recorder.file?.uri ?? null);
  const previewStatus = useAudioPlayerStatus(previewPlayer);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const togglePreview = () => {
    setPreviewError(null);

    if (previewStatus.playing) {
      previewPlayer.pause();
      return;
    }

    if (previewStatus.duration > 0 && previewStatus.currentTime >= previewStatus.duration - 0.15) {
      void previewPlayer.seekTo(0);
    }

    previewPlayer.play();
  };

  const previewProgress =
    previewStatus.duration > 0
      ? Math.max(0, Math.min(1, previewStatus.currentTime / previewStatus.duration))
      : 0;

  return (
    <View style={styles.container}>
      {recorder.error ? <InlineAlert message={recorder.error} /> : null}
      {previewError ? <InlineAlert message={previewError} /> : null}

      {recorder.isRecording ? (
        // Grabando: estado "en directo", cronómetro grande, onda a todo lo ancho y el botón
        // de detener con un anillo que muestra el tiempo usado sobre el máximo.
        <View style={styles.recordingArea}>
          <View style={styles.liveRow}>
            <View style={styles.recordingDot} />
            <AppText color={colors.textSecondary} variant="label">
              Grabando
            </AppText>
          </View>

          <View style={styles.timerBlock}>
            <AppText style={styles.timer} variant="display">
              {formatDuration(recorder.elapsedMs / 1_000)}
            </AppText>
            <AppText color={colors.textMuted} variant="caption">
              máx. {formatDuration(recorder.maxSeconds)}
            </AppText>
          </View>

          <Waveform
            animated
            barWidth={3}
            bars={32}
            color={colors.primary}
            height={48}
            stretch
          />

          {/* Botón y ayuda juntos, justo bajo la onda: no queda "colgando" al fondo de la hoja. */}
          <View style={styles.stopBlock}>
            <MicButton
              accessibilityLabel="Detener grabación"
              onPress={() => {
                void recorder.stop();
              }}
              progress={recorder.elapsedMs / 1_000 / recorder.maxSeconds}
              recording
              size={64}
            />
            <AppText color={colors.textMuted} variant="caption">
              Toca para terminar
            </AppText>
          </View>
        </View>
      ) : recorder.isBusy ? (
        <LoadingState
          compact
          message={
            recorder.status === 'requesting'
              ? 'Solicitando permiso del micrófono...'
              : 'Preparando el archivo WAV...'
          }
        />
      ) : recorder.file ? (
        <>
          <Card style={styles.previewCard} variant="soft">
            <View style={styles.previewRow}>
              <Pressable
                accessibilityLabel={
                  previewStatus.playing ? 'Pausar grabación' : 'Reproducir grabación'
                }
                accessibilityRole="button"
                onPress={togglePreview}
                style={styles.previewPlay}
              >
                {previewStatus.playing ? (
                  <Pause color={colors.onPrimary} fill={colors.onPrimary} size={18} />
                ) : (
                  <Play color={colors.onPrimary} fill={colors.onPrimary} size={18} />
                )}
              </Pressable>

              <View style={styles.previewText}>
                <AppText variant="bodyStrong">Grabación lista</AppText>
                <AppText color={colors.textMuted} variant="caption">
                  {formatDuration(recorder.file.durationSeconds)} ·{' '}
                  {formatBytes(recorder.file.size)}
                </AppText>
              </View>
            </View>

            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${previewProgress * 100}%` }]} />
            </View>
          </Card>

          <Button
            fullWidth
            label="Usar esta grabación"
            onPress={() => onComplete(recorder.file as SelectedAudioFile)}
          />
          <Button
            fullWidth
            icon={<RotateCcw color={colors.text} size={16} />}
            label="Grabar de nuevo"
            onPress={recorder.reset}
            variant="secondary"
          />
        </>
      ) : (
        <>
          <View style={styles.recordArea}>
            <MicButton
              accessibilityLabel="Iniciar grabación"
              onPress={() => {
                void recorder.start();
              }}
              size={88}
            />

            <AppText variant="bodyStrong">Toca para grabar</AppText>
            <AppText align="center" color={colors.textMuted} variant="caption">
              Máximo 3 minutos. Convertiremos la captura del micrófono a WAV para que el
              backend pueda analizarla.
            </AppText>
          </View>

          {recorder.status === 'error' ? (
            <Button
              fullWidth
              label="Intentar de nuevo"
              onPress={() => {
                void recorder.start();
              }}
              variant="secondary"
            />
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  recordingArea: {
    alignItems: 'center',
    gap: spacing.md,
  },
  stopBlock: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  liveRow: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  timerBlock: {
    alignItems: 'center',
  },
  timer: {
    fontSize: 42,
    fontVariant: ['tabular-nums'],
    lineHeight: 50,
  },
  recordingDot: {
    backgroundColor: colors.danger,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  recordArea: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 12,
  },
  previewCard: {
    gap: spacing.md,
    padding: 15,
  },
  previewRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  previewPlay: {
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radii.pill,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  previewText: {
    flex: 1,
    gap: spacing.xxs,
  },
  progressTrack: {
    backgroundColor: colors.track,
    borderRadius: radii.pill,
    height: 4,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    height: '100%',
  },
});
