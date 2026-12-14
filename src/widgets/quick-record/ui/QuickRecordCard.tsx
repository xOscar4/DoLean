import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { AudioLines, Mic, Pause, Play, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ProjectForm, type ProjectFormValues } from '@/entities/project';
import { useAudioRecorder } from '@/features/audio';
import { formatDuration } from '@/shared/lib';
import { colors, gradients, radii, spacing } from '@/shared/theme';
import { AppText, Button, InlineAlert, MicButton, SheetModal, Waveform } from '@/shared/ui';

import { useQuickRecordSave, type QuickRecordStage } from '../model/use-quick-record-save';

const BUTTON_SIZE = 88;
/** Degradado morado de la tarjeta: destaca sobre el resto de Inicio sin romper la paleta. */
const CARD_GRADIENT = gradients.feature;

function defaultProjectName(): string {
  const now = new Date();
  const date = now.toLocaleDateString('es', { day: 'numeric', month: 'short' });
  const time = now.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  return `Grabación ${date}, ${time}`;
}

function stageLabel(stage: QuickRecordStage, uploadRatio: number | null): string {
  switch (stage) {
    case 'creating':
      return 'Creando el proyecto...';
    case 'uploading':
      return uploadRatio !== null
        ? `Subiendo la grabación... ${Math.round(uploadRatio * 100)} %`
        : 'Subiendo la grabación...';
    case 'starting':
      return 'Iniciando el análisis...';
  }
}

/**
 * Inicio en un toque: grabar → nombrar → proyecto creado, audio subido y análisis en marcha.
 * Compone la grabación (features/audio), la creación de proyecto (features/project) y la
 * subida/análisis (entities/audio); por eso vive en widgets.
 *
 * Diseño: tarjeta horizontal compacta, texto a la izquierda y micrófono grande a la derecha;
 * al grabar, el título pasa a ser el cronómetro y el botón muestra un anillo con el tiempo usado.
 */
export function QuickRecordCard() {
  const recorder = useAudioRecorder();
  const saving = useQuickRecordSave();
  const [sheetVisible, setSheetVisible] = useState(false);
  const [defaultName, setDefaultName] = useState('');

  const file = recorder.file;
  const previewPlayer = useAudioPlayer(file?.uri ?? null);
  const previewStatus = useAudioPlayerStatus(previewPlayer);

  const openSheet = () => {
    setDefaultName(defaultProjectName());
    setSheetVisible(true);
  };

  const stopPreview = () => {
    if (previewStatus.playing) {
      previewPlayer.pause();
    }
  };

  const togglePreview = () => {
    if (previewStatus.playing) {
      previewPlayer.pause();
      return;
    }

    if (previewStatus.duration > 0 && previewStatus.currentTime >= previewStatus.duration - 0.15) {
      void previewPlayer.seekTo(0);
    }
    previewPlayer.play();
  };

  const discard = () => {
    Alert.alert('Descartar grabación', 'La grabación se borrará y no se creará ningún proyecto.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          stopPreview();
          setSheetVisible(false);
          saving.reset();
          recorder.reset();
        },
      },
    ]);
  };

  const handleMainPress = () => {
    if (recorder.isRecording) {
      // Al terminar de grabar se abre directamente el formulario del proyecto
      // (si la grabación falla, el formulario no se muestra porque no hay archivo).
      void recorder.stop().then(openSheet);
      return;
    }

    if (file) {
      openSheet();
      return;
    }

    void recorder.start();
  };

  const handleSave = async (values: ProjectFormValues) => {
    if (!file) {
      return;
    }

    stopPreview();
    const result = await saving.save(file, values);

    if (result) {
      setSheetVisible(false);
      saving.reset();
      recorder.reset();
      router.push({ pathname: '/analyses/[id]', params: { id: result.analysisId } });
    }
  };

  const title = recorder.isBusy
    ? recorder.status === 'requesting'
      ? 'Pidiendo el micrófono...'
      : 'Preparando...'
    : recorder.isRecording
      ? formatDuration(recorder.elapsedMs / 1_000)
      : file
        ? 'Grabación lista'
        : 'Graba tu voz y mide tu afinación';

  const subtitle = recorder.isRecording
    ? `Toca para detener · máx. ${formatDuration(recorder.maxSeconds)}`
    : file
      ? `${formatDuration(file.durationSeconds)} · toca para guardarla`
      : 'Toca el micrófono: creamos el proyecto y lo analizamos';

  const alreadyCreated = saving.projectCreated(file);

  return (
    <LinearGradient
      colors={CARD_GRADIENT}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={[styles.card, recorder.isRecording && styles.cardRecording]}
    >
      <View pointerEvents="none" style={styles.glow} />

      <View style={styles.headerRow}>
        <AudioLines color={recorder.isRecording ? colors.danger : colors.primary} size={14} />
        <AppText color={colors.textSecondary} style={styles.flex} variant="overline">
          {recorder.isRecording ? 'GRABANDO' : 'GRABACIÓN RÁPIDA'}
        </AppText>
        {file && !recorder.isRecording ? (
          <Pressable
            accessibilityLabel="Descartar la grabación"
            accessibilityRole="button"
            hitSlop={8}
            onPress={discard}
            style={styles.discard}
          >
            <Trash2 color={colors.textMuted} size={18} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.row}>
        <Pressable
          accessibilityElementsHidden
          disabled={recorder.isBusy}
          importantForAccessibility="no-hide-descendants"
          onPress={handleMainPress}
          style={styles.texts}
        >
          {recorder.isRecording ? (
            <View style={styles.titleRow}>
              <View style={styles.recDot} />
              <AppText style={styles.timer} variant="display">
                {title}
              </AppText>
            </View>
          ) : (
            <AppText numberOfLines={3} variant="title">
              {title}
            </AppText>
          )}

          {/* Onda a todo el ancho de la columna de texto. */}
          <Waveform
            animated={recorder.isRecording}
            barWidth={3}
            bars={22}
            color={recorder.isRecording ? colors.danger : colors.primary}
            height={30}
            stretch
          />

          <AppText color={colors.textSecondary} numberOfLines={2} variant="caption">
            {subtitle}
          </AppText>
        </Pressable>

        <MicButton
          accessibilityLabel={
            recorder.isRecording
              ? 'Detener grabación'
              : file
                ? 'Guardar la grabación como proyecto'
                : 'Empezar a grabar'
          }
          disabled={recorder.isBusy}
          onPress={handleMainPress}
          progress={
            recorder.isRecording ? recorder.elapsedMs / 1_000 / recorder.maxSeconds : null
          }
          pulsing={!file}
          recording={recorder.isRecording}
          size={BUTTON_SIZE}
        />
      </View>

      {recorder.error ? <InlineAlert message={recorder.error} /> : null}

      <SheetModal
        onClose={() => {
          if (!saving.isSaving) {
            stopPreview();
            setSheetVisible(false);
          }
        }}
        subtitle="Ponle nombre a tu proyecto. Guardaremos la grabación y empezaremos a analizarla."
        title="Nuevo proyecto"
        visible={sheetVisible && file !== null}
      >
        {file ? (
          <View style={styles.sheet}>
            <View style={styles.preview}>
              <Pressable
                accessibilityLabel={
                  previewStatus.playing ? 'Pausar la grabación' : 'Escuchar la grabación'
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
              <View style={styles.flex}>
                <AppText variant="bodyStrong">Tu grabación</AppText>
                <AppText color={colors.textMuted} variant="caption">
                  {formatDuration(file.durationSeconds)} · escúchala antes de guardar
                </AppText>
              </View>
            </View>

            {saving.stage ? (
              <InlineAlert message={stageLabel(saving.stage, saving.uploadRatio)} tone="info" />
            ) : null}

            {alreadyCreated ? (
              // El proyecto ya existe (falló un paso posterior): solo se reintenta lo pendiente.
              <>
                <InlineAlert
                  message={saving.error ?? 'El proyecto ya se creó. Reintenta para terminar.'}
                />
                <Button
                  fullWidth
                  label="Reintentar"
                  loading={saving.isSaving}
                  onPress={() => {
                    // El proyecto ya existe: el nombre no se vuelve a enviar.
                    void handleSave({ name: defaultName, description: '' });
                  }}
                />
              </>
            ) : (
              <ProjectForm
                defaultValues={{ name: defaultName }}
                isSubmitting={saving.isSaving}
                onSubmit={handleSave}
                serverError={saving.error}
                submitLabel="Guardar y analizar"
              />
            )}

            <Button
              disabled={saving.isSaving}
              fullWidth
              icon={<Mic color={colors.text} size={16} />}
              label="Grabar de nuevo"
              onPress={() => {
                stopPreview();
                setSheetVisible(false);
                saving.reset();
                recorder.reset();
                void recorder.start();
              }}
              variant="secondary"
            />
          </View>
        ) : null}
      </SheetModal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderColor: colors.primaryBorder,
    borderRadius: radii.xxl,
    borderWidth: 1,
    gap: spacing.md,
    minHeight: 220,
    // El anillo que late crece más que el botón: se recorta dentro de la tarjeta.
    overflow: 'hidden',
    padding: spacing.xxl,
  },
  glow: {
    backgroundColor: colors.primarySubtle,
    borderRadius: 140,
    height: 220,
    left: -70,
    position: 'absolute',
    top: -90,
    width: 220,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 24,
  },
  cardRecording: {
    borderColor: colors.dangerBorder,
  },
  row: {
    alignItems: 'center',
    // Ocupa el alto extra de la tarjeta y centra texto y botón verticalmente.
    flex: 1,
    flexDirection: 'row',
    gap: spacing.lg,
  },
  texts: {
    flex: 1,
    gap: spacing.md,
  },
  timer: {
    fontVariant: ['tabular-nums'],
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  recDot: {
    backgroundColor: colors.danger,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  discard: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 32,
    justifyContent: 'center',
    marginVertical: -4,
    width: 32,
  },
  sheet: {
    gap: spacing.lg,
  },
  preview: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: spacing.md,
    padding: 12,
  },
  previewPlay: {
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radii.pill,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  flex: {
    flex: 1,
    gap: spacing.xxs,
  },
});
