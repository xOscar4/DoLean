import { ArrowLeft, FileAudio, Mic, UploadCloud } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import {
  useStartAnalysis,
  useUploadAudioFile,
  type AnalysisStart,
  type AudioFile,
  type SelectedAudioFile,
} from '@/entities/audio';
import { normalizeApiError } from '@/shared/api';
import { formatBytes, formatDuration } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Button, Card, InlineAlert, SheetModal } from '@/shared/ui';

import { validateSelectedAudio } from '../../config/audio.config';
import { usePickAudio } from '../../pick-audio/model/use-pick-audio';
import { RecordAudioPanel } from '../../record-audio/ui/RecordAudioPanel';

type Step = 'source' | 'record' | 'review';
type Phase = 'idle' | 'uploading' | 'starting';

interface AddAudioSheetProps {
  visible: boolean;
  projectId: string;
  onClose: () => void;
  onCreated?: (analysis: AnalysisStart, audioFile: AudioFile) => void;
}

const stepCopy: Record<Step, { title: string; subtitle: string }> = {
  source: {
    title: 'Añadir grabación',
    subtitle: 'Graba con el micrófono o elige un archivo WAV/MP3 para analizarlo.',
  },
  record: {
    title: 'Grabar audio',
    subtitle: 'Captura hasta 3 minutos. La toma se convierte a WAV automáticamente.',
  },
  review: {
    title: 'Revisar y subir',
    subtitle: 'Verifica el archivo antes de enviarlo al análisis de afinación.',
  },
};

function getFormatLabel(file: SelectedAudioFile): string {
  return file.name.toLowerCase().endsWith('.mp3') ? 'MP3' : 'WAV';
}

export function AddAudioSheet({ visible, projectId, onClose, onCreated }: AddAudioSheetProps) {
  const pickAudio = usePickAudio();
  const upload = useUploadAudioFile();
  const startAnalysis = useStartAnalysis();

  const [step, setStep] = useState<Step>('source');
  const [selected, setSelected] = useState<SelectedAudioFile | null>(null);
  const [uploaded, setUploaded] = useState<AudioFile | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBusy = phase !== 'idle';

  const reset = () => {
    setStep('source');
    setSelected(null);
    setUploaded(null);
    setPhase('idle');
    setProgress(0);
    setPicking(false);
    setError(null);
    upload.reset();
    startAnalysis.reset();
  };

  const close = (force = false) => {
    if (!force && isBusy) {
      return;
    }

    onClose();
    reset();
  };

  const handlePicked = (file: SelectedAudioFile) => {
    const validation = validateSelectedAudio(file);

    if (validation) {
      setError(validation);
      return;
    }

    setError(null);
    setSelected(file);
    setStep('review');
  };

  const handlePickFile = async () => {
    if (picking || isBusy) {
      return;
    }

    setError(null);
    setPicking(true);

    try {
      const file = await pickAudio();

      if (file) {
        handlePicked(file);
      }
    } catch (pickError) {
      setError(normalizeApiError(pickError).message);
    } finally {
      setPicking(false);
    }
  };

  const handleRecorded = (file: SelectedAudioFile) => {
    handlePicked(file);
  };

  const handleConfirm = async () => {
    if (!selected || isBusy) {
      return;
    }

    const validation = validateSelectedAudio(selected);

    if (validation) {
      setError(validation);
      return;
    }

    setError(null);
    setProgress(0);

    let audioFile = uploaded;

    try {
      if (!audioFile) {
        setPhase('uploading');
        audioFile = await upload.mutateAsync({
          projectId,
          input: selected,
          onProgress: (event) => setProgress(event.ratio),
        });
        setUploaded(audioFile);
      }

      setPhase('starting');
      const analysis = await startAnalysis.mutateAsync(audioFile.id);
      onCreated?.(analysis, audioFile);
      close(true);
    } catch (confirmError) {
      const normalized = normalizeApiError(confirmError);

      if (normalized.status === 409) {
        setError(
          'Ya existe un análisis en ejecución para esta grabación. Espera a que termine y vuelve a abrirla desde su tarjeta.',
        );
      } else if (audioFile) {
        setError(
          `La grabación se subió correctamente, pero no pudimos iniciar el análisis. ${normalized.message}`,
        );
      } else {
        setError(normalized.message);
      }

      setPhase('idle');
    }
  };

  const handleSelectAnother = () => {
    if (isBusy) {
      return;
    }

    setSelected(null);
    setUploaded(null);
    setProgress(0);
    setError(null);
    setStep('source');
    upload.reset();
    startAnalysis.reset();
  };

  const copy = stepCopy[step];

  return (
    <SheetModal
      onClose={() => close()}
      subtitle={copy.subtitle}
      title={copy.title}
      visible={visible}
    >
      {step === 'source' ? (
        <Animated.View entering={FadeIn.duration(240)} style={styles.body}>
          <Pressable
            accessibilityLabel="Grabar audio con el micrófono"
            accessibilityRole="button"
            disabled={picking}
            onPress={() => setStep('record')}
            style={({ pressed }) => [styles.sourceCard, pressed && styles.sourcePressed]}
          >
            <View style={[styles.sourceIcon, { backgroundColor: colors.primarySoft }]}>
              <Mic color={colors.primary} size={24} />
            </View>
            <View style={styles.sourceText}>
              <AppText variant="bodyStrong">Grabar ahora</AppText>
              <AppText color={colors.textMuted} variant="caption">
                Usa el micrófono del dispositivo y obtén un WAV listo para el backend.
              </AppText>
            </View>
          </Pressable>

          <Pressable
            accessibilityLabel="Elegir un archivo de audio"
            accessibilityRole="button"
            disabled={picking}
            onPress={() => {
              void handlePickFile();
            }}
            style={({ pressed }) => [styles.sourceCard, pressed && styles.sourcePressed]}
          >
            <View style={[styles.sourceIcon, { backgroundColor: colors.accentSoft }]}>
              {picking ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <FileAudio color={colors.accent} size={24} />
              )}
            </View>
            <View style={styles.sourceText}>
              <AppText variant="bodyStrong">
                {picking ? 'Abriendo selector...' : 'Elegir archivo'}
              </AppText>
              <AppText color={colors.textMuted} variant="caption">
                Selecciona un WAV o MP3 de hasta 50 MB y 3 minutos.
              </AppText>
            </View>
          </Pressable>

          {error ? <InlineAlert message={error} /> : null}

          <InlineAlert
            message="El backend solo acepta WAV y MP3. Si tu archivo está en otro formato, conviértelo antes de subirlo."
            tone="info"
          />
        </Animated.View>
      ) : step === 'record' ? (
        <Animated.View entering={FadeIn.duration(240)} style={styles.body}>
          <Button
            icon={<ArrowLeft color={colors.textSecondary} size={16} />}
            label="Cambiar método"
            onPress={() => setStep('source')}
            size="sm"
            style={styles.backAction}
            variant="ghost"
          />

          {/* Sin esto, un error de validación tras grabar no se veía y "no pasaba nada". */}
          {error ? <InlineAlert message={error} /> : null}

          <RecordAudioPanel onComplete={handleRecorded} />
        </Animated.View>
      ) : selected ? (
        <Animated.View entering={FadeInUp.duration(280)} style={styles.body}>
          <Card style={styles.summaryCard} variant="soft">
            <View style={styles.summaryRow}>
              <View style={styles.summaryIcon}>
                <FileAudio color={colors.primary} size={22} />
              </View>
              <View style={styles.summaryText}>
                <AppText numberOfLines={2} variant="bodyStrong">
                  {selected.name}
                </AppText>
                <AppText color={colors.textMuted} variant="caption">
                  {getFormatLabel(selected)} · {formatBytes(selected.size)} ·{' '}
                  {selected.durationSeconds !== null
                    ? formatDuration(selected.durationSeconds)
                    : 'Duración por verificar'}
                </AppText>
              </View>
            </View>
          </Card>

          {isBusy ? (
            <View style={styles.progressBlock}>
              <View style={styles.progressHeader}>
                <View style={styles.progressLabelRow}>
                  <ActivityIndicator color={colors.info} size="small" />
                  <AppText variant="bodyStrong">
                    {phase === 'uploading' ? 'Subiendo grabación...' : 'Iniciando análisis...'}
                  </AppText>
                </View>
                {phase === 'uploading' ? (
                  <AppText color={colors.textMuted} variant="caption">
                    {Math.round(progress * 100)}%
                  </AppText>
                ) : null}
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width:
                        phase === 'starting'
                          ? '100%'
                          : `${Math.max(4, Math.round(progress * 100))}%`,
                    },
                  ]}
                />
              </View>

              <AppText color={colors.textMuted} variant="caption">
                {phase === 'uploading'
                  ? 'Mantén la aplicación abierta hasta que termine la carga.'
                  : 'El servidor está encolando el trabajo de análisis.'}
              </AppText>
            </View>
          ) : null}

          {error ? <InlineAlert message={error} /> : null}

          {!isBusy ? (
            <View style={styles.actions}>
              <Button
                fullWidth
                icon={<UploadCloud color={colors.onPrimary} size={17} />}
                label={uploaded ? 'Reintentar análisis' : 'Subir y analizar'}
                onPress={() => {
                  void handleConfirm();
                }}
              />

              <Button
                fullWidth
                label={uploaded ? 'Cambiar archivo' : 'Elegir otro archivo'}
                onPress={handleSelectAnother}
                variant="secondary"
              />
            </View>
          ) : null}

          {uploaded && !isBusy ? (
            <InlineAlert
              message="La grabación ya está en el proyecto. Si el análisis no inicia, puedes abrirla desde su tarjeta."
              tone="info"
            />
          ) : null}

          <View style={styles.hintRow}>
            <UploadCloud color={colors.textFaint} size={15} />
            <AppText color={colors.textFaint} style={styles.hintText} variant="caption">
              El análisis se ejecuta en segundo plano y puede tardar unos segundos.
            </AppText>
          </View>
        </Animated.View>
      ) : null}
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: spacing.lg,
  },
  sourceCard: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.lg,
    padding: 16,
  },
  sourcePressed: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.borderStrong,
  },
  sourceIcon: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  sourceText: {
    flex: 1,
    gap: spacing.xs,
  },
  backAction: {
    alignSelf: 'flex-start',
  },
  summaryCard: {
    padding: 15,
  },
  summaryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  summaryIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  summaryText: {
    flex: 1,
    gap: spacing.xs,
  },
  progressBlock: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: 14,
  },
  progressHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  progressTrack: {
    backgroundColor: colors.track,
    borderRadius: radii.pill,
    height: 6,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: colors.info,
    borderRadius: radii.pill,
    height: '100%',
  },
  actions: {
    gap: spacing.md,
  },
  hintRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  hintText: {
    flexShrink: 1,
  },
});
