import { router, type Href } from 'expo-router';
import {
  Download,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import {
  getStartAnalysisErrorMessage,
  useAnalysisLink,
  useDeleteAudioFile,
  useStartAnalysis,
  type AudioFile,
} from '@/entities/audio';
import { getErrorMessage } from '@/shared/api';
import { formatBytes, formatDuration, formatRelativeDate } from '@/shared/lib';
import { colors, radii } from '@/shared/theme';
import {
  AppText,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  InlineAlert,
  Waveform,
} from '@/shared/ui';

import { useAudioFilePlayback } from '../../playback';
import { useDownloadAudio } from '../model/use-download-audio';
import { useShareAudio } from '../model/use-share-audio';

interface AudioFileCardProps {
  audioFile: AudioFile;
  index?: number;
  onAnalysisStarted?: (analysisId: string) => void;
  onOpenAnalysis?: (analysisId: string) => void;
}

export function AudioFileCard({
  audioFile,
  index = 0,
  onAnalysisStarted,
  onOpenAnalysis,
}: AudioFileCardProps) {
  const playback = useAudioFilePlayback(audioFile);
  const sharing = useShareAudio(audioFile);
  const downloading = useDownloadAudio(audioFile);
  const analysisLink = useAnalysisLink(audioFile.id);
  const startAnalysis = useStartAnalysis();
  const deleteAudio = useDeleteAudioFile();
  const [confirmVisible, setConfirmVisible] = useState(false);

  const openAnalysis = (analysisId: string) => {
    if (onOpenAnalysis) {
      onOpenAnalysis(analysisId);
      return;
    }

    router.push(`/analyses/${analysisId}` as Href);
  };

  const handleAnalyze = () => {
    if (analysisLink) {
      openAnalysis(analysisLink.analysisId);
      return;
    }

    startAnalysis.mutate(audioFile.id, {
      onSuccess: (result) => {
        if (onAnalysisStarted) {
          onAnalysisStarted(result.analysisId);
          return;
        }

        router.push(`/analyses/${result.analysisId}` as Href);
      },
    });
  };

  const handleNewAnalysis = () => {
    // El backend responde 409 si ya hay un análisis activo; el botón queda
    // deshabilitado mientras la solicitud está en curso.
    if (startAnalysis.isPending) {
      return;
    }

    startAnalysis.mutate(audioFile.id, {
      onSuccess: (result) => {
        openAnalysis(result.analysisId);
      },
    });
  };

  const handleDelete = () => {
    deleteAudio.mutate(
      { audioFileId: audioFile.id, projectId: audioFile.projectId },
      {
        onSuccess: () => {
          setConfirmVisible(false);
          Alert.alert('Grabación eliminada', 'El archivo se eliminó del proyecto.');
        },
      },
    );
  };

  const closeConfirm = () => {
    if (!deleteAudio.isPending) {
      setConfirmVisible(false);
      deleteAudio.reset();
    }
  };

  const formatLabel = audioFile.originalFilename.toLowerCase().endsWith('.mp3') ? 'MP3' : 'WAV';
  const playLabel = playback.isPlaying
    ? 'Pausar grabación'
    : playback.isLoading
      ? 'Cancelar reproducción'
      : 'Reproducir grabación';

  return (
    <Animated.View entering={FadeInUp.delay(Math.min(index, 8) * 55).duration(420)}>
      <Card style={styles.card} variant="surface">
        <View style={styles.topRow}>
          <View style={styles.iconWrap}>
            <Music2 color={colors.primary} size={20} />
          </View>

          <View style={styles.titleBlock}>
            <AppText numberOfLines={1} variant="bodyStrong">
              {audioFile.originalFilename}
            </AppText>
            <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
              {formatDuration(audioFile.durationSeconds)} · {formatBytes(audioFile.sizeBytes)} ·{' '}
              {formatRelativeDate(audioFile.createdAt)}
            </AppText>
          </View>

          <Pressable
            accessibilityLabel={playLabel}
            accessibilityRole="button"
            hitSlop={6}
            onPress={() => {
              void playback.toggle();
            }}
            style={styles.playButton}
          >
            {playback.isLoading ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : playback.isPlaying ? (
              <Pause color={colors.onPrimary} fill={colors.onPrimary} size={18} />
            ) : (
              <Play color={colors.onPrimary} fill={colors.onPrimary} size={18} />
            )}
          </Pressable>
        </View>

        <View style={styles.metaRow}>
          <Badge label={formatLabel} tone="neutral" />
          {analysisLink ? <Badge label="Análisis solicitado" tone="accent" /> : null}
        </View>

        <Waveform
          animated={playback.isPlaying}
          bars={28}
          color={playback.isPlaying ? colors.accent : colors.primary}
          height={22}
          style={styles.wave}
        />

        {playback.duration > 0 ? (
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${playback.progress * 100}%` }]} />
          </View>
        ) : null}

        {playback.error ? <InlineAlert message={playback.error} /> : null}
        {downloading.error ? <InlineAlert message={downloading.error} /> : null}
        {sharing.error ? <InlineAlert message={sharing.error} /> : null}
        {startAnalysis.error ? (
          <InlineAlert message={getStartAnalysisErrorMessage(startAnalysis.error)} />
        ) : null}

        <View style={styles.actions}>
          <Button
            icon={<Sparkles color={analysisLink ? colors.text : colors.onPrimary} size={16} />}
            label={analysisLink ? 'Ver análisis' : 'Analizar'}
            loading={!analysisLink && startAnalysis.isPending}
            onPress={handleAnalyze}
            size="sm"
            style={styles.primaryAction}
            variant={analysisLink ? 'secondary' : 'primary'}
          />

          <Button
            accessibilityLabel="Descargar audio original"
            icon={<Download color={colors.textSecondary} size={17} />}
            loading={downloading.downloading}
            onPress={() => {
              void downloading.download();
            }}
            size="sm"
            variant="secondary"
          />

          <Button
            accessibilityLabel="Compartir grabación"
            icon={<Share2 color={colors.textSecondary} size={17} />}
            loading={sharing.sharing}
            onPress={() => {
              void sharing.share();
            }}
            size="sm"
            variant="secondary"
          />

          <Button
            accessibilityLabel="Eliminar grabación"
            icon={<Trash2 color={colors.danger} size={17} />}
            onPress={() => setConfirmVisible(true)}
            size="sm"
            variant="danger"
          />
        </View>

        {analysisLink ? (
          <Button
            fullWidth
            icon={<RotateCcw color={colors.textSecondary} size={16} />}
            label="Nuevo análisis"
            loading={startAnalysis.isPending}
            onPress={handleNewAnalysis}
            size="sm"
            variant="ghost"
          />
        ) : null}
      </Card>

      <ConfirmDialog
        confirmLabel="Eliminar"
        destructive
        error={deleteAudio.error ? getErrorMessage(deleteAudio.error) : null}
        loading={deleteAudio.isPending}
        message={`Se eliminará "${audioFile.originalFilename}" y su audio dejará de estar disponible. Esta acción no se puede deshacer.`}
        onCancel={closeConfirm}
        onConfirm={handleDelete}
        title="¿Eliminar esta grabación?"
        visible={confirmVisible}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.sm,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  playButton: {
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radii.pill,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  wave: {
    alignSelf: 'flex-start',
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
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryAction: {
    flex: 1,
  },
});
