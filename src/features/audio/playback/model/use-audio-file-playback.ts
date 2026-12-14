import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { downloadAudioFile, type AudioFile } from '@/entities/audio';

import {
  useProtectedAudioPlayback,
  type ProtectedAudioSource,
} from './use-protected-audio-playback';

/**
 * Reproductor de la grabación original. Es una envoltura del reproductor genérico:
 * conserva exactamente la misma API pública que tenía antes de S4.5.
 */
export function useAudioFilePlayback(audioFile?: AudioFile | null) {
  const source = useMemo<ProtectedAudioSource | null>(
    () =>
      audioFile ? { id: audioFile.id, download: () => downloadAudioFile(audioFile) } : null,
    [audioFile],
  );
  const {
    toggle,
    playFrom,
    pause,
    isPlaying,
    isLoading,
    isBuffering,
    currentTime,
    duration,
    progress,
    error,
  } = useProtectedAudioPlayback(source);

  // La pantalla anterior sigue montada en el Stack: al perder el foco se pausa
  // para no solaparse con el reproductor A/B de la pantalla de versiones.
  useFocusEffect(
    useCallback(() => {
      return () => {
        pause();
      };
    }, [pause]),
  );

  return {
    toggle,
    /** Reproduce desde un segundo concreto (p. ej. al mantener pulsada una nota del piano roll). */
    playFrom,
    isPlaying,
    isLoading,
    isBuffering,
    currentTime,
    duration,
    progress,
    error,
  };
}
