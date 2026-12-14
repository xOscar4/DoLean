import { ChevronRight, FileAudio } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { AnalysisStart, AudioFile } from '@/entities/audio';
import { AddAudioSheet } from '@/features/audio';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, MicButton, Waveform } from '@/shared/ui';

interface AddAudioCtaProps {
  projectId: string;
  onCreated?: (analysis: AnalysisStart, audioFile: AudioFile) => void;
}

/**
 * Sección "Graba tu voz" de la tarjeta del proyecto: texto a la izquierda, micrófono a la
 * derecha (como en Inicio) y un acceso para subir un archivo. No dibuja tarjeta propia: va
 * dentro de la cabecera del proyecto. Todo abre la hoja de "Añadir grabación".
 */
export function AddAudioCta({ projectId, onCreated }: AddAudioCtaProps) {
  const [visible, setVisible] = useState(false);
  const open = () => setVisible(true);

  return (
    <>
      <View style={styles.section}>
        <View style={styles.row}>
          <Pressable
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onPress={open}
            style={styles.texts}
          >
            <AppText variant="subtitle">Graba tu voz</AppText>
            <AppText color={colors.textSecondary} variant="caption">
              Añade una toma a este proyecto y analizamos su afinación.
            </AppText>
            <Waveform animated={false} barWidth={3} bars={22} height={24} stretch />
          </Pressable>

          <MicButton accessibilityLabel="Grabar o subir audio" onPress={open} size={72} />
        </View>

        {/* Alternativa a grabar: fila completa con icono, texto, límites y flecha. */}
        <Pressable
          accessibilityLabel="Subir un archivo WAV o MP3"
          accessibilityRole="button"
          onPress={open}
          style={({ pressed }) => [styles.upload, pressed && styles.pressed]}
        >
          <View style={styles.uploadIcon}>
            <FileAudio color={colors.accent} size={20} />
          </View>
          <View style={styles.uploadText}>
            <AppText variant="label">¿Ya tienes la grabación?</AppText>
            <AppText color={colors.textMuted} variant="caption">
              Sube un WAV o MP3 · máx. 50 MB y 3 min
            </AppText>
          </View>
          <ChevronRight color={colors.textMuted} size={18} />
        </Pressable>
      </View>

      <AddAudioSheet
        onClose={() => setVisible(false)}
        onCreated={onCreated}
        projectId={projectId}
        visible={visible}
      />
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
  },
  texts: {
    flex: 1,
    gap: spacing.sm,
  },
  upload: {
    alignItems: 'center',
    backgroundColor: colors.scrim,
    borderColor: colors.glassBorder,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    minHeight: 64,
    padding: spacing.md,
  },
  uploadIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radii.md,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  uploadText: {
    flex: 1,
    gap: spacing.xxs,
  },
  pressed: {
    backgroundColor: colors.glass,
    transform: [{ scale: 0.98 }],
  },
});
