import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import {
  AudioLines,
  ChevronDown,
  ChevronUp,
  Clock,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import {
  IN_TUNE_CENTS,
  useAnalysisQuery,
  useAudioFileQuery,
  useProcessingJobQuery,
  type ProcessingJob,
} from '@/entities/audio';
import {
  DEFAULT_CORRECTION_SETTINGS,
  removeCorrectionTracking,
  useCheckUnconfirmedCorrection,
  useCorrectionTracking,
  useCreateCorrection,
  useInvalidateCorrectionVersions,
  useWorkerWake,
  type AutoCorrection,
  type CorrectionJobStatus,
  type CorrectionSettings,
  type CorrectionTracking,
} from '@/entities/correction';
import { useAudioFilePlayback } from '@/features/audio';
import {
  AutoCorrectionPanel,
  buildDefaultSelection,
  buildEdits,
  CorrectionProgress,
  CorrectionSettingsPanel,
  getCorrectableNotes,
  isOutOfTune,
  MAX_CORRECTION_EDITS,
  NotePianoRollEditor,
  NoteSelectionList,
  selectionFromEdits,
  type CorrectionSelection,
  type PianoRollPlayback,
} from '@/features/correction';
import { getErrorMessage, normalizeApiError } from '@/shared/api';
import { formatRelativeDate } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InfoButton,
  InlineAlert,
  LoadingState,
  Screen,
  SegmentedControl,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

import { CorrectionHero } from './components/CorrectionHero';
import { TrackingHero } from './components/TrackingHero';
import { ModePicker } from './components/ModePicker';
import { StepHeader } from './components/StepHeader';

/** Sin respuesta del procesador tras 2 min en cola: se avisa de un posible atasco. */
const STALL_WARNING_MS = 2 * 60_000;
/** Tras 10 min en cola se ofrece olvidar el trabajo (único modo de liberar el bloqueo). */
const STALL_FORGET_MS = 10 * 60_000;
const CLOCK_TICK_MS = 10_000;

type FormMode = 'auto' | 'manual';


type EditorView = 'roll' | 'list';

/** Dos vistas sobre la misma selección: el piano roll táctil y la lista accesible con − / +. */
const VIEW_OPTIONS = [
  { value: 'roll', label: 'Piano roll' },
  { value: 'list', label: 'Lista' },
] as const;

const DEFAULT_AUTO: AutoCorrection = { scale: 'detected', minShiftCents: 10 };

/** Resumen de los ajustes para la cabecera plegada: "Fuerza 100 % · natural · 60 ms". */
function describeSettings(settings: CorrectionSettings): string {
  const parts = [`Fuerza ${Math.round(settings.strength * 100)} %`];
  parts.push(settings.retuneSpeedMs === null ? 'natural' : `retune ${settings.retuneSpeedMs} ms`);
  parts.push(`transición ${settings.transitionMs} ms`);
  if (settings.humanize > 0) {
    parts.push(`humanizar ${Math.round(settings.humanize * 100)} %`);
  }
  return parts.join(' · ');
}

/** Resumen corto de lo que se pidió, para el seguimiento y los envíos sin confirmar. */
function describeRequest(edits: readonly unknown[] | undefined, auto: AutoCorrection | undefined): string {
  if (auto) {
    return auto.scale === 'chromatic' ? 'Automática · cromática' : 'Automática · tonalidad detectada';
  }

  const count = edits?.length ?? 0;
  return count > 0 ? `${count} ${count === 1 ? 'nota' : 'notas'}` : '';
}

interface PausedSnapshot {
  jobId: string;
  job: ProcessingJob | null;
}

/** Reloj de baja frecuencia para evaluar los umbrales de atasco sin re-renderizar en exceso. */
function useNow(enabled: boolean): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const interval = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(interval);
  }, [enabled]);

  return now;
}

function getTrackingTitle(status: CorrectionJobStatus | null, paused: boolean): string {
  if (paused) {
    return 'Seguimiento en pausa';
  }

  switch (status) {
    case 'pending':
      return 'Tu corrección está en cola';
    case 'processing':
      return 'Corrigiendo la afinación';
    case 'completed':
      return 'Versión corregida creada';
    case 'failed':
      return 'La corrección no pudo completarse';
    default:
      return 'Consultando el estado del trabajo';
  }
}

export function CorrectionPage() {
  const { analysisId: analysisIdParam } = useLocalSearchParams<{
    analysisId?: string | string[];
  }>();
  const analysisId = Array.isArray(analysisIdParam) ? analysisIdParam[0] : analysisIdParam;

  const analysisQuery = useAnalysisQuery(analysisId);
  const analysis = analysisQuery.data;
  // Grabación original para escucharla sobre el piano roll mientras se edita.
  const audioFileQuery = useAudioFileQuery(analysis?.audioFileId);
  const playback = useAudioFilePlayback(audioFileQuery.data);
  const rollPlayback: PianoRollPlayback | undefined = audioFileQuery.data
    ? {
        isPlaying: playback.isPlaying,
        isLoading: playback.isLoading,
        currentTime: playback.currentTime,
        duration: playback.duration,
        error: playback.error,
        onToggle: () => {
          void playback.toggle();
        },
        onPlayFrom: (seconds) => {
          void playback.playFrom(seconds);
        },
      }
    : undefined;
  const {
    tracking,
    unconfirmed,
    isLoaded: trackingLoaded,
    remove: removeTracking,
    removeUnconfirmed,
  } = useCorrectionTracking(analysisId);
  const createCorrection = useCreateCorrection();
  const checkUnconfirmed = useCheckUnconfirmedCorrection();
  // El registro "sin confirmar" se escribe antes del POST: mientras la petición sigue
  // en curso se mantiene el formulario; si termina sin 202 claro, se muestra el panel.
  const showUnconfirmed = unconfirmed !== null && !createCorrection.isPending;

  // "Dejar de seguir" solo pausa el polling local: se pasa null al hook y se conservan los IDs.
  const [pausedSnapshot, setPausedSnapshot] = useState<PausedSnapshot | null>(null);
  const isPaused = tracking !== null && pausedSnapshot?.jobId === tracking.jobId;
  const jobQuery = useProcessingJobQuery(tracking && !isPaused ? tracking.jobId : null);
  const job: ProcessingJob | null = isPaused
    ? (pausedSnapshot?.job ?? null)
    : (jobQuery.data ?? null);
  const jobStatus = job?.status ?? null;
  const isJobActive = jobStatus === null || jobStatus === 'pending' || jobStatus === 'processing';

  // Plan gratuito de Render: mientras el trabajo siga pendiente y la pantalla esté visible,
  // se despierta al worker con la URL que devolvió el backend (sin token, sin bloquear la UI).
  const isFocused = useIsFocused();
  useWorkerWake(
    tracking?.workerWakeUrl,
    isFocused && tracking !== null && !isPaused && (jobStatus === null || jobStatus === 'pending'),
  );

  const jobNotFound =
    tracking !== null &&
    !isPaused &&
    jobQuery.isError &&
    normalizeApiError(jobQuery.error).status === 404;
  const [notFoundNotice, setNotFoundNotice] = useState(false);

  useEffect(() => {
    if (!jobNotFound || !analysisId) {
      return;
    }

    // El trabajo ya no existe en el servidor: el seguimiento local deja de tener sentido.
    void removeCorrectionTracking(analysisId).then(() => setNotFoundNotice(true));
  }, [jobNotFound, analysisId]);

  // Al completarse el trabajo, la lista de versiones de ese audio queda desactualizada.
  const invalidateVersions = useInvalidateCorrectionVersions();
  const completedAudioFileId = jobStatus === 'completed' ? (tracking?.audioFileId ?? null) : null;

  useEffect(() => {
    if (completedAudioFileId) {
      invalidateVersions(completedAudioFileId);
    }
  }, [completedAudioFileId, invalidateVersions]);

  const openVersions = (audioFileId: string) => {
    router.push({ pathname: '/versions/[audioFileId]', params: { audioFileId } });
  };

  const isQueued = tracking !== null && jobStatus === 'pending';
  const now = useNow(isQueued);
  const createdAtMs = tracking ? Date.parse(tracking.createdAt) : Number.NaN;
  const queuedFor = Number.isFinite(createdAtMs) ? now - createdAtMs : 0;
  const showStallWarning = isQueued && queuedFor > STALL_WARNING_MS;
  const canForget = isQueued && queuedFor > STALL_FORGET_MS;

  // --- Formulario ---
  const [formMode, setFormMode] = useState<FormMode>('auto');
  const [autoConfig, setAutoConfig] = useState<AutoCorrection>(DEFAULT_AUTO);
  const [settings, setSettings] = useState<CorrectionSettings>(DEFAULT_CORRECTION_SETTINGS);
  const [selection, setSelection] = useState<CorrectionSelection | null>(null);
  const [editorView, setEditorView] = useState<EditorView>('roll');
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Mientras se arrastra una nota en el piano roll, la pantalla no debe desplazarse.
  const [rollInteracting, setRollInteracting] = useState(false);
  const correctableNotes = useMemo(
    () => getCorrectableNotes(analysis?.notes ?? []),
    [analysis?.notes],
  );
  const defaultSelection = useMemo(
    () => buildDefaultSelection(correctableNotes),
    [correctableNotes],
  );
  const currentSelection = selection ?? defaultSelection;
  const outOfTuneCount = useMemo(
    () => correctableNotes.filter(isOutOfTune).length,
    [correctableNotes],
  );
  const validation = useMemo(
    () => buildEdits(correctableNotes, currentSelection),
    [correctableNotes, currentSelection],
  );

  // No duplicar: sin envío hasta conocer el seguimiento, con un trabajo seguido,
  // con un envío sin confirmar, durante la mutación o tras un 202.
  const submitLocked =
    !trackingLoaded ||
    tracking !== null ||
    unconfirmed !== null ||
    createCorrection.isPending ||
    createCorrection.isSuccess;

  const canSubmit = formMode === 'auto' || validation.ok;
  // 422 `nothing_to_correct`: "ya está afinado con esa escala". No es un fallo.
  const submitError = createCorrection.isError ? normalizeApiError(createCorrection.error) : null;
  const nothingToCorrect = submitError?.code === 'nothing_to_correct';

  const handleSubmit = () => {
    if (submitLocked || !analysis || analysis.status !== 'completed' || !canSubmit) {
      return;
    }

    setNotFoundNotice(false);
    createCorrection.mutate({
      audioFileId: analysis.audioFileId,
      analysisId: analysis.id,
      mode:
        formMode === 'auto'
          ? { kind: 'auto', auto: autoConfig }
          : { kind: 'manual', edits: validation.ok ? validation.edits : [] },
      settings,
    });
  };

  const returnToForm = async (
    nextSelection: CorrectionSelection | null,
    previousAuto?: AutoCorrection,
  ) => {
    if (previousAuto) {
      setFormMode('auto');
      setAutoConfig(previousAuto);
    } else if (nextSelection) {
      setFormMode('manual');
    }
    setSelection(nextSelection);
    setPausedSnapshot(null);
    createCorrection.reset();
    checkUnconfirmed.reset();
    await removeTracking();
    await removeUnconfirmed();
  };

  const selectionFromPrevious = (edits: CorrectionTracking['edits']) => {
    const previous =
      edits && correctableNotes.length > 0 ? selectionFromEdits(correctableNotes, edits) : null;
    return previous && Object.keys(previous).length > 0 ? previous : null;
  };

  const retryWithPreviousSelection = () => {
    void returnToForm(selectionFromPrevious(tracking?.edits), tracking?.auto);
  };

  const confirmResend = () => {
    Alert.alert(
      'Volver a enviar',
      'No encontramos una versión nueva, pero eso no garantiza que el servidor no recibiera el envío anterior: podría seguir pendiente o haber fallado. Si lo recibió, una nueva solicitud generaría otra versión corregida.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Volver a enviar',
          style: 'destructive',
          onPress: () => {
            void returnToForm(selectionFromPrevious(unconfirmed?.edits), unconfirmed?.auto);
          },
        },
      ],
    );
  };

  const confirmForget = () => {
    Alert.alert(
      'Olvidar este trabajo',
      'DoLean dejará de seguir esta corrección, pero el trabajo puede seguir en el servidor. Si envías una nueva solicitud, podría generarse otra versión corregida.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Olvidar',
          style: 'destructive',
          onPress: () => {
            void returnToForm(null);
          },
        },
      ],
    );
  };

  const goToAnalysis = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    if (analysisId) {
      router.replace({ pathname: '/analyses/[id]', params: { id: analysisId } });
      return;
    }

    router.replace('/projects');
  };

  const renderTracking = () => {
    if (!tracking) {
      return null;
    }

    const requestSummary = describeRequest(tracking.edits, tracking.auto);

    return (
      <>
        <TrackingHero
          paused={isPaused}
          status={jobStatus}
          subtitle={`Solicitada ${formatRelativeDate(tracking.createdAt)}${
            requestSummary ? ` · ${requestSummary}` : ''
          }`}
          title={getTrackingTitle(jobStatus, isPaused)}
        >
          <CorrectionProgress
            errorMessage={job?.errorMessage}
            live={!isPaused}
            status={jobStatus}
          />
        </TrackingHero>

        {isPaused ? (
          <InlineAlert
            message={
              jobStatus
                ? 'No estamos consultando el servidor. El último estado conocido se muestra arriba.'
                : 'No estamos consultando el servidor.'
            }
            tone="info"
          />
        ) : null}

        {jobQuery.isError && !jobNotFound && !isPaused ? (
          <>
            <InlineAlert
              message={`No pudimos consultar el estado. ${getErrorMessage(jobQuery.error)}`}
            />
            <Button
              label="Reintentar consulta"
              loading={jobQuery.isFetching}
              onPress={() => {
                void jobQuery.refetch();
              }}
              size="sm"
              variant="secondary"
            />
          </>
        ) : null}

        {showStallWarning ? (
          <InlineAlert
            message="El servidor aún no ha empezado a procesar. Es posible que el procesador de correcciones no esté activo."
            tone="warning"
          />
        ) : null}

        {isJobActive ? (
          <View style={styles.trackingInfo}>
            {!isPaused && !jobQuery.isError ? (
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Clock color={colors.info} size={16} />
                </View>
                <AppText color={colors.textSecondary} style={styles.flex} variant="caption">
                  Se actualiza solo. Puedes salir y volver cuando quieras.
                </AppText>
                <InfoButton
                  paragraphs={[
                    'La app consulta el estado del trabajo cada 2 segundos. Si sales de esta pantalla, al volver retoma el seguimiento.',
                    '«Dejar de seguir» solo detiene esas consultas: la corrección continúa en el servidor. DoLean no permite cancelar una corrección ya iniciada.',
                    'Al terminar se crea una versión nueva del audio; tu grabación original no se modifica.',
                  ]}
                  title="¿Cómo funciona el seguimiento?"
                />
              </View>
            ) : null}

            {isPaused ? (
              <Button
                fullWidth
                icon={<Play color={colors.text} size={16} />}
                label="Reanudar seguimiento"
                onPress={() => setPausedSnapshot(null)}
                variant="secondary"
              />
            ) : (
              <Button
                fullWidth
                icon={<Pause color={colors.text} size={16} />}
                label="Dejar de seguir"
                onPress={() => setPausedSnapshot({ jobId: tracking.jobId, job })}
                variant="secondary"
              />
            )}

            {canForget ? (
              <Button
                fullWidth
                icon={<Clock color={colors.danger} size={16} />}
                label="Olvidar este trabajo"
                onPress={confirmForget}
                variant="danger"
              />
            ) : null}
          </View>
        ) : null}

        {jobStatus === 'completed' ? (
          <>
            <Button
              fullWidth
              icon={<AudioLines color={colors.onPrimary} size={18} />}
              label="Escuchar y comparar"
              onPress={() => openVersions(tracking.audioFileId)}
              size="lg"
            />
            <Button
              fullWidth
              icon={<RotateCcw color={colors.text} size={16} />}
              label="Nueva corrección"
              onPress={() => {
                void returnToForm(null);
              }}
              variant="secondary"
            />
            <Button fullWidth label="Volver al análisis" onPress={goToAnalysis} variant="secondary" />
          </>
        ) : null}

        {jobStatus === 'failed' ? (
          <>
            <Button
              fullWidth
              icon={<RotateCcw color={colors.onPrimary} size={16} />}
              label="Intentar de nuevo"
              onPress={retryWithPreviousSelection}
            />
            <Button fullWidth label="Volver al análisis" onPress={goToAnalysis} variant="secondary" />
          </>
        ) : null}
      </>
    );
  };

  const renderUnconfirmed = () => {
    if (!unconfirmed) {
      return null;
    }

    const found = checkUnconfirmed.data;

    return (
      <>
        <Card style={styles.card} variant="surface">
          <AppText variant="bodyStrong">No sabemos si el servidor recibió tu solicitud</AppText>
          <AppText color={colors.textMuted} variant="caption">
            Enviada {formatRelativeDate(unconfirmed.sentAt)} ·{' '}
            {describeRequest(unconfirmed.edits, unconfirmed.auto)}. La conexión falló antes de
            recibir la confirmación, así que la corrección pudo haberse creado igualmente. Para no
            duplicarla, comprueba primero el servidor.
          </AppText>

          {createCorrection.isError ? (
            <InlineAlert message={getErrorMessage(createCorrection.error)} />
          ) : null}

          {found === true ? (
            <InlineAlert
              message="Encontramos una versión corregida creada después de tu envío: el servidor sí procesó la solicitud."
              tone="success"
            />
          ) : null}
          {found === false ? (
            <InlineAlert
              message="No hay versiones nuevas. Puede que el servidor no recibiera la solicitud, o que la recibiera y siga pendiente o haya fallado; sin su identificador no se puede consultar."
              tone="warning"
            />
          ) : null}
          {checkUnconfirmed.isError ? (
            <InlineAlert
              message={`No pudimos comprobarlo. ${getErrorMessage(checkUnconfirmed.error)}`}
            />
          ) : null}

          <Button
            fullWidth
            icon={<Search color={colors.text} size={16} />}
            label="Comprobar en el servidor"
            loading={checkUnconfirmed.isPending}
            onPress={() =>
              checkUnconfirmed.mutate({
                audioFileId: unconfirmed.audioFileId,
                sentAt: unconfirmed.sentAt,
              })
            }
            variant="secondary"
          />
        </Card>

        {found === true ? (
          <>
            <Button
              fullWidth
              icon={<RotateCcw color={colors.onPrimary} size={16} />}
              label="Nueva corrección"
              onPress={() => {
                void returnToForm(null);
              }}
            />
            <Button
              fullWidth
              icon={<AudioLines color={colors.text} size={16} />}
              label="Ver versiones"
              onPress={() => openVersions(unconfirmed.audioFileId)}
              variant="secondary"
            />
          </>
        ) : null}
        {found === false ? (
          <Button
            fullWidth
            icon={<RotateCcw color={colors.danger} size={16} />}
            label="Volver a enviar…"
            onPress={confirmResend}
            variant="danger"
          />
        ) : null}
        <Button fullWidth label="Volver al análisis" onPress={goToAnalysis} variant="secondary" />
      </>
    );
  };

  const renderForm = () => {
    if (analysisQuery.isPending) {
      return <LoadingState message="Cargando las notas del análisis..." />;
    }

    if (analysisQuery.isError) {
      return (
        <ErrorState
          message={getErrorMessage(analysisQuery.error)}
          onRetry={() => {
            void analysisQuery.refetch();
          }}
          title="No pudimos abrir el análisis"
        />
      );
    }

    if (!analysis) {
      return null;
    }

    if (analysis.status !== 'completed') {
      return (
        <EmptyState
          action={
            <Button label="Volver al análisis" onPress={goToAnalysis} size="sm" variant="secondary" />
          }
          description={
            analysis.status === 'failed'
              ? 'El análisis falló, así que no hay notas que corregir. Solicita un nuevo análisis primero.'
              : 'La corrección solo está disponible cuando el análisis ha terminado. Vuelve cuando el análisis esté completado.'
          }
          icon={Clock}
          title="Análisis no completado"
        />
      );
    }

    if (correctableNotes.length === 0) {
      return (
        <EmptyState
          action={
            <Button label="Volver al análisis" onPress={goToAnalysis} size="sm" variant="secondary" />
          }
          description="Ninguna nota del análisis tiene un tono detectado, por lo que no hay nada que corregir."
          icon={Music2}
          title="Sin notas corregibles"
        />
      );
    }

    const selectedCount = Object.keys(currentSelection).length;
    const isManual = formMode === 'manual';
    const submitLabel = isManual
      ? selectedCount > 0
        ? `Corregir ${selectedCount} ${selectedCount === 1 ? 'nota' : 'notas'}`
        : 'Corregir afinación'
      : 'Corregir automáticamente';

    return (
      <>
        <CorrectionHero
          fileName={audioFileQuery.data?.originalFilename ?? null}
          keyLabel={analysis.keyLabel}
          noteCount={correctableNotes.length}
          outOfTuneCount={outOfTuneCount}
          score={analysis.tuningScore}
        />

        {/* Paso 1: modo de corrección. */}
        <View style={styles.step}>
          <StepHeader step={1} title="¿Cómo quieres corregir?" />
          <ModePicker
            disabled={createCorrection.isPending}
            onChange={(next) => {
              setFormMode(next);
              createCorrection.reset();
            }}
            value={formMode}
          />
        </View>

        {/* Paso 2: notas (manual) o escala (automática). */}
        <View style={styles.step}>
          {isManual ? (
            <StepHeader
              right={
                <View style={styles.countPill}>
                  <AppText color={colors.primary} variant="label">
                    {selectedCount}/{MAX_CORRECTION_EDITS}
                  </AppText>
                </View>
              }
              step={2}
              subtitle={`Ya marcamos las desviadas más de ±${IN_TUNE_CENTS} ¢. Arrástralas para cambiar su objetivo.`}
              title="Elige las notas"
            />
          ) : (
            <StepHeader
              step={2}
              subtitle="El servidor elige el objetivo de cada nota según la escala."
              title="Elige la escala"
            />
          )}

          {isManual && outOfTuneCount > MAX_CORRECTION_EDITS && selection === null ? (
            <InlineAlert
              message={`Hay ${outOfTuneCount} notas desafinadas. Cada solicitud admite como máximo ${MAX_CORRECTION_EDITS}: se seleccionaron las primeras en orden temporal. Para corregirlas todas, usa el modo automático.`}
              tone="info"
            />
          ) : null}

          <Card style={styles.card} variant="surface">
            {isManual ? (
              <>
                <SegmentedControl
                  accessibilityLabel="Vista del editor de notas"
                  onChange={setEditorView}
                  options={VIEW_OPTIONS}
                  value={editorView}
                />
                {editorView === 'roll' ? (
                  <NotePianoRollEditor
                    disabled={createCorrection.isPending}
                    notes={correctableNotes}
                    onInteractionChange={setRollInteracting}
                    onSelectionChange={setSelection}
                    playback={rollPlayback}
                    selection={currentSelection}
                  />
                ) : (
                  <NoteSelectionList
                    disabled={createCorrection.isPending}
                    notes={correctableNotes}
                    onSelectionChange={setSelection}
                    selection={currentSelection}
                  />
                )}
              </>
            ) : (
              <AutoCorrectionPanel
                analysisId={analysis.id}
                disabled={createCorrection.isPending}
                onChange={(next) => {
                  setAutoConfig(next);
                  createCorrection.reset();
                }}
                value={autoConfig}
              />
            )}
          </Card>
        </View>

        {/* Paso 3: cómo suena (plegado por defecto). */}
        <View style={styles.step}>
          <StepHeader step={3} title="Ajusta cómo suena" subtitle="Opcional" />
          <Card style={styles.card} variant="surface">
            <Pressable
              accessibilityHint="Muestra u oculta los ajustes de cómo suena la corrección"
              accessibilityRole="button"
              accessibilityState={{ expanded: settingsOpen }}
              onPress={() => setSettingsOpen((open) => !open)}
              style={styles.cardHeader}
            >
              <View style={styles.headerIcon}>
                <SlidersHorizontal color={colors.primary} size={18} />
              </View>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">
                  {settingsOpen ? 'Ajustes de la corrección' : 'Valores actuales'}
                </AppText>
                <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
                  {describeSettings(settings)}
                </AppText>
              </View>
              {settingsOpen ? (
                <ChevronUp color={colors.textMuted} size={18} />
              ) : (
                <ChevronDown color={colors.textMuted} size={18} />
              )}
            </Pressable>
            {settingsOpen ? (
              <>
                <AppText color={colors.textMuted} variant="caption">
                  Los valores por defecto (100 %, normal, natural, sin humanizar) dan una
                  corrección completa que conserva el vibrato.
                </AppText>
                <CorrectionSettingsPanel
                  disabled={createCorrection.isPending}
                  onChange={setSettings}
                  value={settings}
                />
              </>
            ) : null}
          </Card>
        </View>

        {isManual && !validation.ok ? (
          <InlineAlert message={validation.reason} tone="warning" />
        ) : null}
        {submitError ? (
          <InlineAlert
            message={
              nothingToCorrect
                ? `¡Nada que corregir! ${submitError.message}.`
                : submitError.message
            }
            tone={nothingToCorrect ? 'success' : 'danger'}
          />
        ) : null}

        {/* Resumen y envío. */}
        <View style={styles.submitBox}>
          <View style={styles.cardHeader}>
            <Wand2 color={colors.primary} size={18} />
            <AppText color={colors.textSecondary} style={styles.flex} variant="caption">
              {isManual
                ? `Se corregirán ${selectedCount} ${selectedCount === 1 ? 'nota' : 'notas'} · ${describeSettings(settings)}`
                : `Corrección automática · ${describeSettings(settings)}`}
            </AppText>
          </View>
          <Button
            disabled={submitLocked || !canSubmit}
            fullWidth
            icon={<Wand2 color={colors.onPrimary} size={18} />}
            label={submitLabel}
            loading={createCorrection.isPending}
            onPress={handleSubmit}
            size="lg"
          />
        </View>
      </>
    );
  };

  return (
    <Screen
      contentContainerStyle={styles.screen}
      padded
      scroll
      scrollEnabled={!rollInteracting}
    >
      <PageHeader
        onBack={goToAnalysis}
        subtitle="Solicita una versión con la afinación corregida"
        title="Corrección"
      />

      {!analysisId ? (
        <ErrorState
          message="No encontramos el identificador del análisis en la ruta."
          onRetry={goToAnalysis}
          title="Corrección no disponible"
        />
      ) : !trackingLoaded ? (
        <LoadingState message="Comprobando correcciones en curso..." />
      ) : tracking ? (
        renderTracking()
      ) : showUnconfirmed ? (
        renderUnconfirmed()
      ) : (
        <>
          {notFoundNotice ? (
            <InlineAlert
              message="No se encontró el trabajo de corrección en el servidor. Se borró el seguimiento local y puedes enviar una nueva solicitud."
              tone="warning"
            />
          ) : null}
          {renderForm()}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.lg,
    paddingBottom: 32,
    paddingTop: 10,
  },
  card: {
    gap: spacing.md,
    padding: 16,
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  headerIcon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  flex: {
    flex: 1,
  },
  section: {
    gap: spacing.md,
  },
  step: {
    gap: spacing.md,
  },
  trackingInfo: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.md,
    padding: 14,
  },
  infoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  infoIcon: {
    alignItems: 'center',
    backgroundColor: colors.infoSoft,
    borderRadius: 16,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  countPill: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  submitBox: {
    backgroundColor: colors.surface,
    borderColor: colors.primaryBorder,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.md,
    padding: 14,
  },
});
