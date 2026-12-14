import { router, type Href } from 'expo-router';
import {
  BarChart3,
  Download,
  MoreHorizontal,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Trash2,
  type LucideIcon,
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
import { colors, radii, spacing } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  ConfirmDialog,
  InlineAlert,
  SheetModal,
  Waveform,
} from '@/shared/ui';

import { useAudioFilePlayback } from '../../playback';
import { useDownloadAudio } from '../model/use-download-audio';
import { useShareAudio } from '../model/use-share-audio';

interface OptionTileProps {
  icon: LucideIcon;
  label: string;
  description: string;
  tint: string;
  background: string;
  onPress: () => void;
  disabled?: boolean;
}

/** Ficha de una acción del menú: icono en un círculo de color, nombre y explicación breve. */
function OptionTile({
  icon: Icon,
  label,
  description,
  tint,
  background,
  onPress,
  disabled = false,
}: OptionTileProps) {
  return (
    <Pressable
      accessibilityHint={description}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        pressed && styles.tilePressed,
        disabled && styles.tileDisabled,
      ]}
    >
      <View style={[styles.tileIcon, { backgroundColor: background }]}>
        <Icon color={tint} size={20} />
      </View>
      <AppText variant="bodyStrong">{label}</AppText>
      <AppText color={colors.textMuted} numberOfLines={2} variant="caption">
        {description}
      </AppText>
    </Pressable>
  );
}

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
  // Acciones secundarias (descargar, compartir, nuevo análisis, eliminar) en un menú
  // para que la tarjeta quede compacta.
  const [menuVisible, setMenuVisible] = useState(false);

  const runFromMenu = (action: () => void) => {
    setMenuVisible(false);
    action();
  };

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
              {formatLabel} · {formatDuration(audioFile.durationSeconds)} ·{' '}
              {formatBytes(audioFile.sizeBytes)} · {formatRelativeDate(audioFile.createdAt)}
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

        {playback.isPlaying || playback.progress > 0 ? (
          <View style={styles.playing}>
            <Waveform
              animated={playback.isPlaying}
              bars={28}
              color={colors.accent}
              height={18}
              style={styles.wave}
            />
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${playback.progress * 100}%` }]} />
            </View>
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
            icon={<BarChart3 color={analysisLink ? colors.text : colors.onPrimary} size={16} />}
            label={analysisLink ? 'Ver análisis' : 'Analizar'}
            loading={!analysisLink && startAnalysis.isPending}
            onPress={handleAnalyze}
            size="sm"
            style={styles.primaryAction}
            variant={analysisLink ? 'secondary' : 'primary'}
          />
          <Button
            accessibilityLabel="Más opciones de la grabación"
            icon={
              downloading.downloading || sharing.sharing || startAnalysis.isPending ? (
                <ActivityIndicator color={colors.textSecondary} size="small" />
              ) : (
                <MoreHorizontal color={colors.textSecondary} size={18} />
              )
            }
            onPress={() => setMenuVisible(true)}
            size="sm"
            variant="secondary"
          />
        </View>
      </Card>

      <SheetModal
        onClose={() => setMenuVisible(false)}
        title="Opciones de la grabación"
        visible={menuVisible}
      >
        <View style={styles.menu}>
          {/* La grabación sobre la que se actúa. */}
          <View style={styles.menuHeader}>
            <View style={styles.iconWrap}>
              <Music2 color={colors.primary} size={20} />
            </View>
            <View style={styles.titleBlock}>
              <AppText numberOfLines={2} variant="bodyStrong">
                {audioFile.originalFilename}
              </AppText>
              <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
                {formatLabel} · {formatDuration(audioFile.durationSeconds)} ·{' '}
                {formatBytes(audioFile.sizeBytes)}
              </AppText>
            </View>
          </View>

          <View style={styles.tiles}>
            {analysisLink ? (
              <OptionTile
                background={colors.infoSoft}
                description="Procesa de nuevo sin perder el resultado actual"
                disabled={startAnalysis.isPending}
                icon={RotateCcw}
                label="Reanalizar"
                onPress={() => runFromMenu(handleNewAnalysis)}
                tint={colors.info}
              />
            ) : null}
            <OptionTile
              background={colors.accentSoft}
              description="Guarda el audio original en tu teléfono"
              icon={Download}
              label="Descargar"
              onPress={() =>
                runFromMenu(() => {
                  void downloading.download();
                })
              }
              tint={colors.accent}
            />
            <OptionTile
              background={colors.primarySoft}
              description="Envíalo por WhatsApp, correo u otra app"
              icon={Share2}
              label="Compartir"
              onPress={() =>
                runFromMenu(() => {
                  void sharing.share();
                })
              }
              tint={colors.primary}
            />
          </View>

          {/* Acción destructiva separada, para no tocarla por error. */}
          <Pressable
            accessibilityHint="Pide confirmación antes de eliminar"
            accessibilityLabel="Eliminar grabación"
            accessibilityRole="button"
            onPress={() => runFromMenu(() => setConfirmVisible(true))}
            style={({ pressed }) => [styles.deleteRow, pressed && styles.tilePressed]}
          >
            <Trash2 color={colors.danger} size={18} />
            <AppText style={styles.deleteText} variant="bodyStrong">
              Eliminar grabación
            </AppText>
          </Pressable>
        </View>
      </SheetModal>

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
    gap: spacing.md,
    padding: 14,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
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
    gap: spacing.xxs,
  },
  playButton: {
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radii.pill,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  playing: {
    gap: spacing.sm,
  },
  menu: {
    gap: spacing.lg,
  },
  menuHeader: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: 12,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  tile: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexBasis: '30%',
    flexGrow: 1,
    gap: spacing.sm,
    padding: 12,
  },
  tilePressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  tileDisabled: {
    opacity: 0.5,
  },
  tileIcon: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    marginBottom: 2,
    width: 40,
  },
  deleteRow: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'center',
    paddingVertical: 13,
  },
  deleteText: {
    color: colors.danger,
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
    gap: spacing.sm,
  },
  primaryAction: {
    flex: 1,
  },
});
