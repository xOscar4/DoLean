import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  useProtectedAudioPlayback,
  type ProtectedAudioSource,
} from '../../playback';

export type ABSide = 'A' | 'B';

/** Margen para aceptar que el reproductor ya llegó a la posición solicitada. */
const POSITION_CONFIRM_TOLERANCE_SECONDS = 1.5;

function clampToDuration(seconds: number, duration: number): number {
  const safe = Math.max(0, seconds);
  return duration > 0 ? Math.min(safe, duration) : safe;
}

/**
 * Comparación A/B con dos reproductores independientes (A = original, B = corregida).
 * Reglas:
 * - Nunca suenan los dos a la vez: antes de reproducir uno se pausa el otro.
 * - Al cambiar de lado durante la reproducción se continúa en el otro desde el mismo segundo.
 * - En pausa, cambiar de lado solo mueve la posición del otro (o la recuerda si aún no se cargó).
 * - Al perder el foco de la pantalla o desmontarse, se pausan ambos.
 */
export function useABPlayback(
  sourceA: ProtectedAudioSource | null,
  sourceB: ProtectedAudioSource | null,
) {
  const a = useProtectedAudioPlayback(sourceA);
  const b = useProtectedAudioPlayback(sourceB);
  const [active, setActive] = useState<ABSide>('A');
  // Posición solicitada que todavía no ha confirmado el reproductor activo.
  const [pendingPosition, setPendingPositionState] = useState<number | null>(null);
  // El ref permite leer la posición al instante dentro del mismo evento; el estado,
  // volver a renderizar la barra de progreso mientras el destino carga.
  const pendingPositionRef = useRef<number | null>(null);
  // Última posición válida conocida, independiente de si el destino está cargado.
  const lastPositionRef = useRef(0);

  const current = active === 'A' ? a : b;
  const other = active === 'A' ? b : a;

  const setPendingPosition = useCallback((value: number | null) => {
    pendingPositionRef.current = value;
    setPendingPositionState(value);
  }, []);

  const pauseA = a.pause;
  const pauseB = b.pause;

  const stopAll = useCallback(() => {
    pauseA();
    pauseB();
  }, [pauseA, pauseB]);

  // Pausa al salir de la pantalla (navegar a otra, volver atrás) y al desmontar.
  useFocusEffect(
    useCallback(() => {
      return () => {
        stopAll();
      };
    }, [stopAll]),
  );

  useEffect(() => {
    return () => {
      stopAll();
    };
  }, [stopAll]);

  // Si cambia la versión comparada, el audio anterior de B no debe seguir sonando.
  const sourceBId = sourceB?.id ?? null;
  useEffect(() => {
    pauseB();
  }, [sourceBId, pauseB]);

  // Mantiene la última posición válida del lado activo. Si hay una posición pendiente
  // se ignoran los estados atrasados que todavía no reflejan el salto solicitado.
  useEffect(() => {
    if (!current.isPlaying) {
      return;
    }

    const reported = current.currentTime;
    const pending = pendingPositionRef.current;

    if (pending !== null) {
      if (reported < pending - POSITION_CONFIRM_TOLERANCE_SECONDS) {
        return;
      }

      setPendingPosition(null);
    }

    lastPositionRef.current = reported;
  }, [current.currentTime, current.isPlaying, setPendingPosition]);

  const togglePlay = useCallback(() => {
    // El lado activo aún carga: el botón cancela la reproducción en cola.
    if (current.isLoading) {
      current.pause();
      return;
    }

    if (current.isPlaying) {
      if (pendingPositionRef.current === null) {
        lastPositionRef.current = current.currentTime;
      }

      current.pause();
      return;
    }

    other.pause();

    const pending = pendingPositionRef.current;

    if (pending !== null) {
      void current.playFrom(pending);
      return;
    }

    void current.play();
  }, [current, other]);

  const select = useCallback(
    (next: ABSide) => {
      if (next === active) {
        return;
      }

      const from = active === 'A' ? a : b;
      const to = next === 'A' ? a : b;
      // La posición pendiente es más reciente que un estado atrasado del reproductor.
      const position =
        pendingPositionRef.current ??
        (from.isReady ? from.currentTime : lastPositionRef.current);
      const wasPlaying = from.isPlaying || from.isLoading;
      const target = clampToDuration(position, to.isReady ? to.duration : 0);

      from.pause();
      lastPositionRef.current = target;
      setPendingPosition(target);
      setActive(next);

      if (wasPlaying) {
        void to.playFrom(target);
        return;
      }

      if (to.isReady) {
        to.seekTo(target);
      }
    },
    [a, active, b, setPendingPosition],
  );

  const currentTime = current.isReady ? current.currentTime : (pendingPosition ?? 0);
  const duration = current.isReady ? current.duration : 0;

  return {
    active,
    select,
    togglePlay,
    stopAll,
    isPlaying: current.isPlaying,
    isLoading: current.isLoading || (current.isReady && current.isBuffering),
    currentTime,
    duration,
    progress: duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0,
    error: current.error,
  };
}
