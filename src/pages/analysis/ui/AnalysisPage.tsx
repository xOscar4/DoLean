import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import {
  AudioLines,
  AudioWaveform,
  Check,
  Gauge,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Timer,
} from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';

import {
  AnalysisStatusBadge,
  buildPitchPoints,
  estimateTonality,
  getStartAnalysisErrorMessage,
  IN_TUNE_CENTS,
  summarizeTuning,
  useAnalysisQuery,
  useAudioFileQuery,
  useStartAnalysis,
} from '@/entities/audio';
import { useAudioFilePlayback, useShareAudio } from '@/features/audio';
import { getErrorMessage } from '@/shared/api';
import { formatCents, formatDuration, formatRelativeDate } from '@/shared/lib';
import { colors, gradients, radii } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  Screen,
  SectionHeader,
  Waveform,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

import { AnalysisNotesList } from './components/AnalysisNotesList';
import { PianoRollChart } from './components/PianoRollChart';
import { PitchDeviationChart } from './components/PitchDeviationChart';

const MAX_VISIBLE_NOTES = 80;

interface MetricCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
}

function MetricCard({ icon, label, value, hint }: MetricCardProps) {
  return (
    <Card style={styles.metricCard} variant="soft">
      <View style={styles.metricIcon}>{icon}</View>
      <AppText color={colors.textMuted} variant="caption">
        {label}
      </AppText>
      <AppText numberOfLines={1} variant="subtitle">
        {value}
      </AppText>
      {hint ? (
        <AppText color={colors.textFaint} numberOfLines={1} variant="caption">
          {hint}
        </AppText>
      ) : null}
    </Card>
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

interface ConfidenceBarProps {
  value: number;
}

function ConfidenceBar({ value }: ConfidenceBarProps) {
  const ratio = Math.max(0, Math.min(1, value));

  return (
    <View style={styles.confidenceBlock}>
      <View style={styles.confidenceHeader}>
        <AppText color={colors.textMuted} variant="caption">
          Confianza de la estimación
        </AppText>
        <AppText variant="caption">{Math.round(ratio * 100)}%</AppText>
      </View>
      <View style={styles.confidenceTrack}>
        <View style={[styles.confidenceFill, { width: `${Math.max(3, ratio * 100)}%` }]} />
      </View>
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
  const tonality = useMemo(
    () => (notes.length >= 3 ? estimateTonality(notes) : null),
    [notes],
  );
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
      <PageHeader
        onBack={goBack}
        subtitle="Afinación y notas detectadas"
        title="Análisis"
      />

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
                Solicitado {formatRelativeDate(analysis.createdAt)} ·{' '}
                {formatDuration(duration)}
              </AppText>

              <Waveform
                animated={isActive}
                bars={30}
                color={colors.textMuted}
                height={28}
                style={styles.heroWave}
              />
            </LinearGradient>
          </Animated.View>

          {audioFileQuery.isError ? (
            <InlineAlert
              message={`No pudimos cargar los datos de la grabación. ${getErrorMessage(audioFileQuery.error)}`}
            />
          ) : null}

          {analysis.status === 'pending' || analysis.status === 'processing' ? (
            <Card style={styles.processingCard} variant="surface">
              <View style={styles.processingHeader}>
                <ActivityIndicator color={colors.info} size="small" />
                <AppText variant="bodyStrong">
                  {analysis.status === 'pending'
                    ? 'Tu análisis está en cola'
                    : 'Analizando la grabación'}
                </AppText>
              </View>

              <AppText color={colors.textMuted} variant="caption">
                El servidor detecta la altura de cada segmento con pYIN y calcula la desviación
                en centésimas respecto a la nota temperada.
              </AppText>

              <View style={styles.steps}>
                <StepRow done label="Archivo recibido y normalizado" />
                <StepRow
                  active={analysis.status === 'processing'}
                  done={false}
                  label="Detección de tono (pYIN)"
                />
                <StepRow label="Notas y desviaciones" />
              </View>

              <InlineAlert
                message="Actualizamos el estado automáticamente cada 2 segundos. Puedes salir de esta pantalla: el análisis continúa en el servidor."
                tone="info"
              />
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
              <Card style={styles.playerCard} variant="surface">
                <View style={styles.playerRow}>
                  <Button
                    accessibilityLabel={playLabel}
                    disabled={!audioFile || audioFileQuery.isPending}
                    icon={
                      playback.isLoading ? (
                        <ActivityIndicator color={colors.onPrimary} size="small" />
                      ) : playback.isPlaying ? (
                        <Pause color={colors.onPrimary} fill={colors.onPrimary} size={18} />
                      ) : (
                        <Play color={colors.onPrimary} fill={colors.onPrimary} size={18} />
                      )
                    }
                    onPress={() => {
                      void playback.toggle();
                    }}
                    size="sm"
                  />

                  <View style={styles.playerText}>
                    <AppText numberOfLines={1} variant="bodyStrong">
                      {audioFile?.originalFilename ?? 'Grabación original'}
                    </AppText>
                    <AppText color={colors.textMuted} variant="caption">
                      {formatDuration(playback.currentTime)} /{' '}
                      {formatDuration(playback.duration || duration)}
                    </AppText>
                  </View>

                  <Button
                    accessibilityLabel="Compartir grabación"
                    disabled={!audioFile || audioFileQuery.isPending}
                    icon={<Share2 color={colors.textSecondary} size={17} />}
                    loading={sharing.sharing}
                    onPress={() => {
                      void sharing.share();
                    }}
                    size="sm"
                    variant="secondary"
                  />
                </View>

                <View style={styles.playerTrack}>
                  <View
                    style={[styles.playerFill, { width: `${playback.progress * 100}%` }]}
                  />
                </View>

                {playback.error ? <InlineAlert message={playback.error} /> : null}
                {sharing.error ? <InlineAlert message={sharing.error} /> : null}
              </Card>

              <Card style={styles.newAnalysisCard} variant="soft">
                <View style={styles.pendingRow}>
                  <View style={styles.pendingIcon}>
                    <RotateCcw color={colors.textMuted} size={18} />
                  </View>
                  <View style={styles.pendingText}>
                    <AppText variant="bodyStrong">
                      {nextAnalysisId ? 'Nuevo análisis solicitado' : '¿Necesitas otro análisis?'}
                    </AppText>
                    <AppText color={colors.textMuted} variant="caption">
                      {nextAnalysisId
                        ? 'Este resultado sigue disponible. Puedes abrir el nuevo análisis ahora o volver a él desde la grabación.'
                        : 'Vuelve a procesar esta grabación sin perder el resultado actual.'}
                    </AppText>
                  </View>
                </View>

                {nextAnalysisId ? (
                  <Button
                    fullWidth
                    label="Abrir nuevo análisis"
                    onPress={openNextAnalysis}
                    size="sm"
                  />
                ) : (
                  <Button
                    fullWidth
                    label="Nuevo análisis"
                    loading={startAnalysis.isPending}
                    onPress={startNewAnalysis}
                    size="sm"
                    variant="secondary"
                  />
                )}

                {startAnalysis.error ? (
                  <InlineAlert message={getStartAnalysisErrorMessage(startAnalysis.error)} />
                ) : null}
              </Card>

              <View style={styles.metricsGrid}>
                <MetricCard
                  icon={<Music2 color={colors.primary} size={17} />}
                  label="Notas detectadas"
                  value={String(tuning.noteCount)}
                />
                <MetricCard
                  hint={`±${IN_TUNE_CENTS} ¢`}
                  icon={<Gauge color={colors.success} size={17} />}
                  label="En afinación"
                  value={
                    tuning.inTuneRatio !== null
                      ? `${Math.round(tuning.inTuneRatio * 100)}%`
                      : '—'
                  }
                />
                <MetricCard
                  hint={
                    tuning.averageAbsCents !== null
                      ? `Abs. ${Math.round(tuning.averageAbsCents)} ¢`
                      : undefined
                  }
                  icon={<AudioWaveform color={colors.primary} size={17} />}
                  label="Desviación media"
                  value={formatCents(tuning.averageCents)}
                />
                <MetricCard
                  hint={formatDuration(duration)}
                  icon={<Timer color={colors.warning} size={17} />}
                  label="Rango"
                  value={
                    tuning.lowestNote && tuning.highestNote
                      ? `${tuning.lowestNote} – ${tuning.highestNote}`
                      : '—'
                  }
                />
              </View>

              <Card style={styles.tonalityCard} variant="highlight">
                <View style={styles.tonalityHeader}>
                  <View style={styles.tonalityIcon}>
                    <Sparkles color={colors.primary} size={20} />
                  </View>
                  <View style={styles.tonalityText}>
                    <AppText variant="bodyStrong">Tonalidad estimada</AppText>
                    <AppText color={colors.textMuted} variant="caption">
                      Calculada en el dispositivo
                    </AppText>
                  </View>
                  <AppText variant="title">{tonality?.label ?? '—'}</AppText>
                </View>

                {tonality ? (
                  <ConfidenceBar value={tonality.confidence} />
                ) : (
                  <AppText color={colors.textMuted} variant="caption">
                    Se necesitan al menos 3 notas detectadas para estimar la tonalidad.
                  </AppText>
                )}

                <InlineAlert
                  message="El backend todavía no expone tonalidad. Esta estimación usa el perfil de Krumhansl-Kessler sobre las notas detectadas y puede diferir de un análisis musical formal."
                  tone="info"
                />
              </Card>

              <View style={styles.section}>
                <SectionHeader
                  subtitle="Centésimas respecto a la nota temperada más cercana"
                  title="Desviación de afinación"
                />
                <Card style={styles.chartCard} variant="surface">
                  <PitchDeviationChart
                    durationSeconds={duration}
                    points={pitchPoints}
                  />
                </Card>
              </View>

              <View style={styles.section}>
                <SectionHeader
                  subtitle={`Vista de solo lectura · ${tuning.noteCount} ${
                    tuning.noteCount === 1 ? 'nota' : 'notas'
                  }`}
                  title="Mapa de notas"
                />
                <Card style={styles.chartCard} variant="surface">
                  <PianoRollChart durationSeconds={duration} notes={notes} />
                </Card>
              </View>

              <View style={styles.section}>
                <SectionHeader
                  subtitle={
                    notes.length > MAX_VISIBLE_NOTES
                      ? `Mostrando ${MAX_VISIBLE_NOTES} de ${notes.length} segmentos`
                      : `${notes.length} ${notes.length === 1 ? 'segmento' : 'segmentos'}`
                  }
                  title="Notas detectadas"
                />

                <Card padded={false} style={styles.notesCard} variant="surface">
                  {notes.length > 0 ? (
                    <View style={styles.notesInner}>
                      <AnalysisNotesList maxItems={MAX_VISIBLE_NOTES} notes={notes} />
                    </View>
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

              <Card style={styles.pendingCard} variant="soft">
                <View style={styles.pendingRow}>
                  <View style={styles.pendingIcon}>
                    <SlidersHorizontal color={colors.textMuted} size={18} />
                  </View>
                  <View style={styles.pendingText}>
                    <AppText variant="bodyStrong">Corrección de afinación disponible</AppText>
                    <AppText color={colors.textMuted} variant="caption">
                      Con «Corregir afinación» eliges notas y su semitono objetivo, y el servidor
                      genera una versión corregida sin modificar el original. La edición avanzada
                      sigue en el editor web.
                    </AppText>
                  </View>
                </View>
              </Card>

              <Button
                fullWidth
                label="Corregir afinación"
                onPress={() => {
                  router.push({
                    pathname: '/corrections/[analysisId]',
                    params: { analysisId: analysis.id },
                  });
                }}
              />

              <Button
                fullWidth
                label="Versiones corregidas"
                onPress={() => {
                  router.push({
                    pathname: '/versions/[audioFileId]',
                    params: { audioFileId: analysis.audioFileId },
                  });
                }}
                variant="secondary"
              />

              <Button
                fullWidth
                label="Volver al proyecto"
                onPress={openProject}
                variant="secondary"
              />
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: 18,
    paddingBottom: 32,
    paddingTop: 10,
  },
  hero: {
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: 7,
    overflow: 'hidden',
    padding: 22,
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
    gap: 14,
    padding: 18,
  },
  newAnalysisCard: {
    gap: 12,
    padding: 16,
  },
  processingHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  steps: {
    gap: 11,
  },
  stepRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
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
  playerCard: {
    gap: 12,
    padding: 16,
  },
  playerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  playerText: {
    flex: 1,
    gap: 2,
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
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: 2,
    padding: 14,
  },
  metricIcon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.sm,
    height: 30,
    justifyContent: 'center',
    marginBottom: 3,
    width: 30,
  },
  tonalityCard: {
    gap: 13,
    padding: 18,
  },
  tonalityHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  tonalityIcon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  tonalityText: {
    flex: 1,
    gap: 1,
  },
  confidenceBlock: {
    gap: 6,
  },
  confidenceHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  confidenceTrack: {
    backgroundColor: colors.track,
    borderRadius: radii.pill,
    height: 6,
    overflow: 'hidden',
  },
  confidenceFill: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    height: '100%',
  },
  section: {
    gap: 10,
  },
  chartCard: {
    padding: 14,
  },
  notesCard: {
    padding: 0,
  },
  notesInner: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  pendingCard: {
    padding: 16,
  },
  pendingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  pendingIcon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.sm,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  pendingText: {
    flex: 1,
    gap: 2,
  },
});
