import { LinearGradient } from 'expo-linear-gradient';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Mic, Pause, Play, RotateCcw, Square } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { SelectedAudioFile } from '@/entities/audio';
import { formatBytes, formatDuration } from '@/shared/lib';
import { colors, gradients, radii } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  InlineAlert,
  LoadingState,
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
        <>
          <View style={styles.timerRow}>
            <View style={styles.recordingDot} />
            <AppText variant="display">{formatDuration(recorder.elapsedMs / 1_000)}</AppText>
            <AppText color={colors.textMuted} variant="caption">
              / {formatDuration(recorder.maxSeconds)}
            </AppText>
          </View>

          <Waveform animated bars={30} color={colors.accent} height={64} />

          <Button
            fullWidth
            icon={<Square color={colors.danger} fill={colors.danger} size={16} />}
            label="Detener grabación"
            onPress={() => {
              void recorder.stop();
            }}
            variant="danger"
          />
        </>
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
            <Pressable
              accessibilityLabel="Iniciar grabación"
              accessibilityRole="button"
              onPress={() => {
                void recorder.start();
              }}
            >
              <LinearGradient
                colors={gradients.primary}
                end={{ x: 1, y: 1 }}
                start={{ x: 0, y: 0 }}
                style={styles.recordButton}
              >
                <Mic color={colors.onPrimary} size={34} />
              </LinearGradient>
            </Pressable>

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
    gap: 16,
  },
  timerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  recordingDot: {
    backgroundColor: colors.danger,
    borderRadius: 6,
    height: 12,
    width: 12,
  },
  recordArea: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  recordButton: {
    alignItems: 'center',
    borderRadius: 48,
    height: 96,
    justifyContent: 'center',
    width: 96,
  },
  previewCard: {
    gap: 12,
    padding: 15,
  },
  previewRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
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
    gap: 2,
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
