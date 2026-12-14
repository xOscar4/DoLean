import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ActivityIndicator, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import {
  AudioLines,
  AudioWaveform,
  Check,
  Gauge,
  Layers,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Timer,
  Trophy,
  Wand2,
} from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';

import {
  AnalysisStatusBadge,
  buildPitchPoints,
  getStartAnalysisErrorMessage,
  summarizeTuning,
  useAnalysisQuery,
  useAudioFileQuery,
  useStartAnalysis,
} from '@/entities/audio';
import { getScoreColor } from '@/entities/progress';
import { useAudioFilePlayback, useShareAudio } from '@/features/audio';
import { getErrorMessage } from '@/shared/api';
import { formatDuration, formatRelativeDate } from '@/shared/lib';
import { colors, gradients, radii, spacing } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  InfoButton,
  LottieAnimation,
  ScoreRing,
  Screen,
  SegmentedControl,
  Waveform,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

import { AnalysisNotesList } from './components/AnalysisNotesList';
import { PianoRollChart } from './components/PianoRollChart';
import { PitchDeviationChart } from './components/PitchDeviationChart';

const MAX_VISIBLE_NOTES = 80;

type DetailView = 'chart' | 'roll' | 'notes';

const DETAIL_OPTIONS = [
  { value: 'chart', label: 'Gráfica' },
  { value: 'roll', label: 'Mapa' },
  { value: 'notes', label: 'Notas' },
] as const;

interface MetricChipProps {
  icon: ReactNode;
  label: string;
  value: string;
}

function MetricChip({ icon, label, value }: MetricChipProps) {
  return (
    // Tarjeta de dato: icono arriba, valor destacado y etiqueta debajo.
    <View style={styles.chip}>
      <View style={styles.chipIcon}>{icon}</View>
      <AppText adjustsFontSizeToFit numberOfLines={1} variant="subtitle">
        {value}
      </AppText>
      <AppText color={colors.textMuted} variant="caption">
        {label}
      </AppText>
    </View>
  );
}

interface StepRowProps {
  label: string;
  done?: boolean;
  active?: boolean;
}

function StepRow({ label, done = false, active = false }: StepRowProps) {
  return (
    <View style={styles.stepRow}>
      <View
        style={[
          styles.stepDot,
          done ? styles.stepDotDone : null,
          active ? styles.stepDotActive : null,
        ]}
      >
        {done ? <Check color={colors.background} size={11} /> : null}
        {active ? <ActivityIndicator color={colors.info} size={9} /> : null}
      </View>
      <AppText
        color={done || active ? colors.text : colors.textMuted}
        variant={done || active ? 'bodyStrong' : 'body'}
      >
        {label}
      </AppText>
    </View>
  );
}

export function AnalysisPage() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const analysisId = Array.isArray(id) ? id[0] : id;

  const analysisQuery = useAnalysisQuery(analysisId);
  const analysis = analysisQuery.data;
  const audioFileQuery = useAudioFileQuery(analysis?.audioFileId);
  const audioFile = audioFileQuery.data;

  const playback = useAudioFilePlayback(audioFile);
  const sharing = useShareAudio(audioFile);
  const startAnalysis = useStartAnalysis();
  // Nuevo análisis solicitado desde este resultado. Se guarda el análisis de
  // origen para no mostrar el aviso si la pantalla cambia de análisis.
  const [requestedAnalysis, setRequestedAnalysis] = useState<{
    sourceId: string;
    analysisId: string;
  } | null>(null);
  const nextAnalysisId =
    requestedAnalysis && analysis && requestedAnalysis.sourceId === analysis.id
      ? requestedAnalysis.analysisId
      : null;
  const [detailView, setDetailView] = useState<DetailView>('chart');
  const scoreTint =
    analysis?.tuningScore !== null && analysis?.tuningScore !== undefined
      ? getScoreColor(analysis.tuningScore)
      : colors.textMuted;
  const playLabel = playback.isPlaying
    ? 'Pausar grabación'
    : playback.isLoading
      ? 'Cancelar reproducción'
      : 'Reproducir grabación';

  const notes = useMemo(
    () => [...(analysis?.notes ?? [])].sort((left, right) => left.startTime - right.startTime),
    [analysis?.notes],
  );
  const tuning = useMemo(() => summarizeTuning(notes), [notes]);
  const pitchPoints = useMemo(() => buildPitchPoints(notes), [notes]);

  const duration =
    analysis?.durationSeconds ?? audioFile?.durationSeconds ?? tuning.durationSeconds;
  const isActive = analysis?.status === 'pending' || analysis?.status === 'processing';

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/projects' as Href);
  };

  const openProject = () => {
    if (audioFile?.projectId) {
      router.push(`/projects/${audioFile.projectId}` as Href);
      return;
    }

    router.replace('/projects' as Href);
  };

  const startNewAnalysis = () => {
    if (!analysis || startAnalysis.isPending) {
      return;
    }

    setRequestedAnalysis(null);
    startAnalysis.mutate(analysis.audioFileId, {
      onSuccess: (result) => {
        setRequestedAnalysis({ sourceId: analysis.id, analysisId: result.analysisId });
      },
    });
  };

  const startFailedAnalysis = () => {
    if (!analysis || startAnalysis.isPending) {
      return;
    }

    startAnalysis.mutate(analysis.audioFileId, {
      onSuccess: (result) => {
        router.replace(`/analyses/${result.analysisId}` as Href);
      },
    });
  };

  const openNextAnalysis = () => {
    if (nextAnalysisId) {
      router.push(`/analyses/${nextAnalysisId}` as Href);
    }
  };

  return (
    <Screen
      contentContainerStyle={styles.screen}
      padded
      refreshControl={
        analysis ? (
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={() => {
              void analysisQuery.refetch();
              void audioFileQuery.refetch();
            }}
            progressBackgroundColor={colors.surface}
            refreshing={analysisQuery.isRefetching}
            tintColor={colors.primary}
          />
        ) : undefined
      }
      scroll
    >
      <PageHeader onBack={goBack} subtitle="Afinación y notas detectadas" title="Análisis" />

      {!analysisId ? (
        <ErrorState
          message="No encontramos el identificador del análisis en la ruta."
          onRetry={goBack}
          retryLabel="Volver"
          title="Análisis no disponible"
        />
      ) : analysisQuery.isPending ? (
        <LoadingState message="Abriendo el análisis..." />
      ) : analysisQuery.isError ? (
        <ErrorState
          message={getErrorMessage(analysisQuery.error)}
          onRetry={() => {
            void analysisQuery.refetch();
          }}
          title="No pudimos abrir el análisis"
        />
      ) : analysis ? (
        <>
          {analysis.status !== 'completed' ? (
            <Animated.View entering={FadeInUp.duration(420)}>
              <LinearGradient
                colors={gradients.heroSoft}
                end={{ x: 1, y: 1 }}
                start={{ x: 0, y: 0 }}
                style={styles.hero}
              >
                <View style={styles.heroOrb} />

                <View style={styles.heroTopRow}>
                  <View style={styles.heroIcon}>
                    <AudioLines color={colors.white} size={24} />
                  </View>
                  <AnalysisStatusBadge status={analysis.status} />
                </View>

                <AppText color={colors.textSecondary} variant="overline">
                  ANÁLISIS DE AUDIO
                </AppText>
                <AppText numberOfLines={2} style={styles.heroTitle} variant="title">
                  {audioFile?.originalFilename ?? 'Grabación'}
                </AppText>
                <AppText color={colors.textSecondary} variant="caption">
                  Solicitado {formatRelativeDate(analysis.createdAt)} · {formatDuration(duration)}
                </AppText>

                {isActive ? (
                  // Ecualizador grande mientras el servidor analiza.
                  <LottieAnimation name="processing" size={120} style={styles.heroLottie} />
                ) : (
                  <Waveform
                    bars={30}
                    color={colors.textMuted}
                    height={28}
                    style={styles.heroWave}
                  />
                )}
              </LinearGradient>
            </Animated.View>
          ) : null}

          {audioFileQuery.isError ? (
            <InlineAlert
              message={`No pudimos cargar los datos de la grabación. ${getErrorMessage(audioFileQuery.error)}`}
            />
          ) : null}

          {analysis.status === 'pending' || analysis.status === 'processing' ? (
            <Card style={styles.processingCard} variant="surface">
              <View style={styles.processingHeader}>
                <AppText style={styles.flexText} variant="bodyStrong">
                  {analysis.status === 'pending'
                    ? 'Tu análisis está en cola'
                    : 'Analizando la grabación'}
                </AppText>
                <InfoButton
                  paragraphs={[
                    'Primero el servidor recibe y normaliza el archivo de audio.',
                    'Después detecta la altura (frecuencia fundamental) de la voz con el algoritmo pYIN de librosa y, a partir de ella, obtiene las notas.',
                    'Para cada nota calcula la desviación en centésimas (¢) respecto a la nota temperada más cercana; ±100 ¢ equivalen a un semitono.',
                  ]}
                  title="¿Cómo se analiza tu voz?"
                />
              </View>

              <View style={styles.steps}>
                <StepRow done label="Archivo recibido y normalizado" />
                <StepRow
                  active={analysis.status === 'processing'}
                  done={false}
                  label="Detección de tono (YIN)"
                />
                <StepRow label="Notas y desviaciones" />
              </View>

              <AppText color={colors.textMuted} variant="caption">
                Se actualiza solo. Puedes salir: el análisis sigue en el servidor.
              </AppText>
            </Card>
          ) : null}

          {analysis.status === 'failed' ? (
            <>
              <ErrorState
                compact
                message={
                  analysis.errorMessage ??
                  'El servidor no pudo procesar esta grabación. Intenta con otro archivo WAV o MP3.'
                }
                title="El análisis no pudo completarse"
              />
              {startAnalysis.error ? (
                <InlineAlert message={getStartAnalysisErrorMessage(startAnalysis.error)} />
              ) : null}
              <Button
                fullWidth
                label="Solicitar nuevo análisis"
                loading={startAnalysis.isPending}
                onPress={startFailedAnalysis}
              />
              <Button
                fullWidth
                label="Volver al proyecto"
                onPress={openProject}
                variant="secondary"
              />
              <InlineAlert
                message="También puedes iniciar el análisis desde la tarjeta de la grabación en el proyecto."
                tone="info"
              />
            </>
          ) : null}

          {analysis.status === 'completed' ? (
            <>
              {/* Resumen: puntuación, tonalidad, métricas y reproductor en una sola tarjeta. */}
              <Animated.View entering={FadeInUp.duration(420)}>
                <LinearGradient
                  colors={gradients.heroSoft}
                  end={{ x: 1, y: 1 }}
                  start={{ x: 0, y: 0 }}
                  style={styles.summary}
                >
                  <View style={styles.heroOrb} />

                  <View style={styles.summaryTop}>
                    <ScoreRing
                      color={
                        analysis.tuningScore !== null
                          ? getScoreColor(analysis.tuningScore)
                          : colors.textMuted
                      }
                      size={96}
                      value={analysis.tuningScore}
                    />
                    <View style={styles.summaryText}>
                      <AppText numberOfLines={2} variant="bodyStrong">
                        {audioFile?.originalFilename ?? 'Grabación'}
                      </AppText>
                      <View style={styles.scoreTitleRow}>
                        <Trophy color={scoreTint} size={14} />
                        <AppText style={{ color: scoreTint }} variant="label">
                          {analysis.scoreLabel ?? 'Sin puntuación'}
                        </AppText>
                      </View>
                      <AppText color={colors.textMuted} variant="caption">
                        {formatRelativeDate(analysis.createdAt)} · {formatDuration(duration)}
                        {analysis.scoredNotes !== null
                          ? ` · ${analysis.scoredNotes} ${analysis.scoredNotes === 1 ? 'nota' : 'notas'}`
                          : ''}
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.chips}>
                    <MetricChip
                      icon={<Music2 color={colors.primary} size={16} />}
                      label="Tonalidad"
                      value={
                        analysis.keyLabel
                          ? `${analysis.keyLabel}${
                              analysis.keyConfidence !== null
                                ? ` · ${Math.round(Math.max(0, Math.min(1, analysis.keyConfidence)) * 100)}%`
                                : ''
                            }`
                          : 'No concluyente'
                      }
                    />
                    <MetricChip
                      icon={<Gauge color={colors.success} size={16} />}
                      label="Afinado"
                      value={
                        analysis.inTuneRatio !== null
                          ? `${Math.round(analysis.inTuneRatio * 100)}%`
                          : '—'
                      }
                    />
                    <MetricChip
                      icon={<AudioWaveform color={colors.primary} size={16} />}
                      label="Desvío medio"
                      value={
                        analysis.meanAbsCents !== null
                          ? `${Math.round(analysis.meanAbsCents)} ¢`
                          : '—'
                      }
                    />
                    <MetricChip
                      icon={<Timer color={colors.warning} size={16} />}
                      label="Rango"
                      value={
                        tuning.lowestNote && tuning.highestNote
                          ? `${tuning.lowestNote}–${tuning.highestNote}`
                          : '—'
                      }
                    />
                  </View>

                  <View style={styles.playerRow}>
                    <Button
                      accessibilityLabel={playLabel}
                      disabled={!audioFile || audioFileQuery.isPending}
                      icon={
                        playback.isLoading ? (
                          <ActivityIndicator color={colors.onPrimary} size="small" />
                        ) : playback.isPlaying ? (
                          <Pause color={colors.onPrimary} fill={colors.onPrimary} size={16} />
                        ) : (
                          <Play color={colors.onPrimary} fill={colors.onPrimary} size={16} />
                        )
                      }
                      onPress={() => {
                        void playback.toggle();
                      }}
                      size="sm"
                    />
                    <View style={styles.playerText}>
                      <View style={styles.playerTrack}>
                        <View
                          style={[styles.playerFill, { width: `${playback.progress * 100}%` }]}
                        />
                      </View>
                      <AppText color={colors.textMuted} variant="caption">
                        {formatDuration(playback.currentTime)} /{' '}
                        {formatDuration(playback.duration || duration)}
                      </AppText>
                    </View>
                    <Button
                      accessibilityLabel="Compartir grabación"
                      disabled={!audioFile || audioFileQuery.isPending}
                      icon={<Share2 color={colors.textSecondary} size={16} />}
                      loading={sharing.sharing}
                      onPress={() => {
                        void sharing.share();
                      }}
                      size="sm"
                      variant="secondary"
                    />
                  </View>

                  {playback.error ? <InlineAlert message={playback.error} /> : null}
                  {sharing.error ? <InlineAlert message={sharing.error} /> : null}
                </LinearGradient>
              </Animated.View>

              {/* Acciones principales, visibles sin hacer scroll. */}
              <View style={styles.actions}>
                <View style={styles.actionMain}>
                  <Button
                    fullWidth
                    icon={<Wand2 color={colors.onPrimary} size={16} />}
                    label="Corregir afinación"
                    onPress={() => {
                      router.push({
                        pathname: '/corrections/[analysisId]',
                        params: { analysisId: analysis.id },
                      });
                    }}
                  />
                </View>
                <View style={styles.actionSide}>
                  <Button
                    fullWidth
                    icon={<Layers color={colors.text} size={16} />}
                    label="Versiones"
                    onPress={() => {
                      router.push({
                        pathname: '/versions/[audioFileId]',
                        params: { audioFileId: analysis.audioFileId },
                      });
                    }}
                    variant="secondary"
                  />
                </View>
              </View>

              {/* Detalle: una sola vista a la vez para no alargar la página. */}
              <View style={styles.section}>
                <SegmentedControl
                  accessibilityLabel="Detalle del análisis"
                  onChange={setDetailView}
                  options={DETAIL_OPTIONS}
                  value={detailView}
                />
                <Card style={styles.chartCard} variant="surface">
                  {detailView === 'chart' ? (
                    <>
                      <AppText color={colors.textMuted} variant="caption">
                        Centésimas respecto a la nota temperada más cercana
                      </AppText>
                      <PitchDeviationChart durationSeconds={duration} points={pitchPoints} />
                    </>
                  ) : detailView === 'roll' ? (
                    <>
                      <AppText color={colors.textMuted} variant="caption">
                        {tuning.noteCount} {tuning.noteCount === 1 ? 'nota' : 'notas'} en el tiempo
                        · solo lectura
                      </AppText>
                      <PianoRollChart durationSeconds={duration} notes={notes} />
                    </>
                  ) : notes.length > 0 ? (
                    <>
                      <AppText color={colors.textMuted} variant="caption">
                        {notes.length > MAX_VISIBLE_NOTES
                          ? `Mostrando ${MAX_VISIBLE_NOTES} de ${notes.length} segmentos`
                          : `${notes.length} ${notes.length === 1 ? 'segmento' : 'segmentos'}`}
                      </AppText>
                      <AnalysisNotesList maxItems={MAX_VISIBLE_NOTES} notes={notes} />
                    </>
                  ) : (
                    <EmptyState
                      compact
                      description="El análisis terminó sin segmentos con altura definida. Prueba con una grabación monofónica más clara."
                      icon={Music2}
                      title="Sin notas detectadas"
                    />
                  )}
                </Card>
              </View>

              {/* Nuevo análisis: acción secundaria, como enlace. */}
              <View style={styles.reanalyze}>
                {nextAnalysisId ? (
                  <Button
                    icon={<RotateCcw color={colors.onPrimary} size={14} />}
                    label="Abrir el nuevo análisis"
                    onPress={openNextAnalysis}
                    size="sm"
                  />
                ) : (
                  <Button
                    icon={<RotateCcw color={colors.textSecondary} size={14} />}
                    label="Volver a analizar esta grabación"
                    loading={startAnalysis.isPending}
                    onPress={startNewAnalysis}
                    size="sm"
                    variant="ghost"
                  />
                )}
                {startAnalysis.error ? (
                  <InlineAlert message={getStartAnalysisErrorMessage(startAnalysis.error)} />
                ) : null}
              </View>
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.xl,
    paddingBottom: 32,
    paddingTop: 10,
  },
  hero: {
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.sm,
    overflow: 'hidden',
    padding: 22,
  },
  summary: {
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.lg,
    overflow: 'hidden',
    padding: 16,
  },
  summaryTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
  },
  summaryText: {
    flex: 1,
    gap: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexBasis: '47%',
    flexGrow: 1,
    gap: spacing.xxs,
    padding: spacing.md,
  },
  chipIcon: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderRadius: radii.sm,
    height: 28,
    justifyContent: 'center',
    marginBottom: spacing.xs,
    width: 28,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionMain: {
    flex: 3,
  },
  actionSide: {
    flex: 2,
  },
  reanalyze: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroOrb: {
    backgroundColor: colors.primaryGlow,
    borderRadius: 150,
    height: 220,
    position: 'absolute',
    right: -70,
    top: -110,
    width: 220,
  },
  heroTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  heroIcon: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: radii.md,
    borderWidth: 1,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  heroTitle: {
    maxWidth: 300,
  },
  heroWave: {
    marginTop: 8,
  },
  processingCard: {
    gap: spacing.lg,
    padding: 18,
  },
  processingHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexText: {
    flex: 1,
  },
  heroLottie: {
    alignSelf: 'center',
  },
  steps: {
    gap: spacing.md,
  },
  stepRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  stepDot: {
    alignItems: 'center',
    borderColor: colors.borderStrong,
    borderRadius: 9,
    borderWidth: 1,
    height: 18,
    justifyContent: 'center',
    width: 18,
  },
  stepDotDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  stepDotActive: {
    backgroundColor: colors.infoSoft,
    borderColor: colors.info,
  },
  playerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  playerText: {
    flex: 1,
    gap: spacing.xxs,
  },
  playerTrack: {
    backgroundColor: colors.track,
    borderRadius: radii.pill,
    height: 5,
    overflow: 'hidden',
  },
  playerFill: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    height: '100%',
  },
  scoreTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  section: {
    gap: spacing.md,
  },
  chartCard: {
    gap: spacing.md,
    padding: 14,
  },
});
