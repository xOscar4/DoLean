import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '@/shared/api';

/**
 * Audio protegido por JWT que se reproduce desde la caché local.
 * `id` identifica la fuente (un cambio de id descarta la carga anterior) y `download`
 * devuelve la URI local del archivo ya descargado con autenticación.
 */
export interface ProtectedAudioSource {
  id: string;
  download: () => Promise<string>;
}

interface LoadedSource {
  sourceId: string | null;
  uri: string | null;
}

interface PlaybackError {
  sourceId: string | null;
  message: string | null;
}

/** Margen para considerar que la reproducción llegó al final y volver a empezar. */
const END_TOLERANCE_SECONDS = 0.15;

function clampTime(seconds: number, duration: number): number {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return duration > 0 ? Math.min(safe, duration) : safe;
}

/**
 * Reproductor genérico: descarga la fuente la primera vez que se pide reproducir,
 * la carga en un `AudioPlayer` de expo-audio y expone controles básicos.
 * `pause`, `play`, `playFrom` y `seekTo` permiten coordinar dos instancias (comparación A/B).
 */
export function useProtectedAudioPlayback(source?: ProtectedAudioSource | null) {
  // 250 ms duplica la frecuencia por defecto (500 ms) para una barra más precisa en A/B.
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [loaded, setLoaded] = useState<LoadedSource>({ sourceId: null, uri: null });
  const [errorState, setErrorState] = useState<PlaybackError>({
    sourceId: null,
    message: null,
  });
  const [loading, setLoading] = useState(false);
  // Se pidió reproducir mientras se descargaba/cargaba: se reproduce en cuanto esté listo.
  const pendingPlayRef = useRef(false);
  // Posición en la que empezar cuando termine la carga (null = donde esté).
  const pendingSeekRef = useRef<number | null>(null);
  // Identifica la última orden de reproducción. Pausar, pedir otra reproducción o
  // desmontar invalida cualquier seek en curso para no arrancar audio obsoleto.
  const commandRef = useRef(0);
  // Evita llamar a play() si el componente se desmontó mientras se esperaba el seek.
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      commandRef.current += 1;
    };
  }, []);

  const localUri = source && loaded.sourceId === source.id ? loaded.uri : null;
  const error = source && errorState.sourceId === source.id ? errorState.message : null;
  const isReady = Boolean(localUri) && status.isLoaded;

  useEffect(() => {
    if (!localUri || !pendingPlayRef.current || !status.isLoaded) {
      return;
    }

    const command = commandRef.current + 1;
    commandRef.current = command;

    void (async () => {
      const startAt = pendingSeekRef.current;

      if (startAt !== null) {
        try {
          await player.seekTo(clampTime(startAt, status.duration));
        } catch {
          // Si el salto falla, se reproduce desde la posición actual.
        }
      }

      // Otra orden (pausa, otro salto o desmontaje) pudo invalidar esta reproducción.
      if (!mountedRef.current || command !== commandRef.current || !pendingPlayRef.current) {
        return;
      }

      pendingSeekRef.current = null;
      pendingPlayRef.current = false;
      player.play();
    })();
  }, [localUri, player, status.duration, status.isLoaded]);

  const load = useCallback(
    async (startAt: number | null) => {
      if (!source) {
        return;
      }

      commandRef.current += 1;
      setLoading(true);
      pendingPlayRef.current = true;
      pendingSeekRef.current = startAt;

      try {
        const uri = await source.download();
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
        player.replace({ uri });
        setLoaded({ sourceId: source.id, uri });
      } catch (playbackError) {
        pendingPlayRef.current = false;
        pendingSeekRef.current = null;
        setErrorState({
          sourceId: source.id,
          message: getErrorMessage(playbackError),
        });
      } finally {
        setLoading(false);
      }
    },
    [player, source],
  );

  /** Reproduce desde la posición actual (o desde el inicio si había terminado). */
  const play = useCallback(async () => {
    if (!source) {
      return;
    }

    if (loading) {
      pendingPlayRef.current = true;
      return;
    }

    setErrorState({ sourceId: source.id, message: null });

    if (localUri) {
      const command = commandRef.current + 1;
      commandRef.current = command;
      const startAt = pendingSeekRef.current;
      pendingSeekRef.current = null;

      try {
        if (startAt !== null) {
          await player.seekTo(clampTime(startAt, status.duration));
        } else if (
          status.duration > 0 &&
          status.currentTime >= status.duration - END_TOLERANCE_SECONDS
        ) {
          await player.seekTo(0);
        }
      } catch {
        // Si el salto falla, se reproduce desde la posición actual.
      }

      // Otra orden (pausa o un nuevo salto) pudo invalidar esta reproducción.
      if (!mountedRef.current || command !== commandRef.current) {
        return;
      }

      pendingPlayRef.current = false;
      player.play();
      return;
    }

    await load(null);
  }, [load, loading, localUri, player, source, status.currentTime, status.duration]);

  /** Reproduce desde `seconds`; si aún no está cargado, descarga, carga y luego salta. */
  const playFrom = useCallback(
    async (seconds: number) => {
      if (!source) {
        return;
      }

      if (loading) {
        pendingPlayRef.current = true;
        pendingSeekRef.current = seconds;
        return;
      }

      setErrorState({ sourceId: source.id, message: null });

      if (localUri) {
        const command = commandRef.current + 1;
        commandRef.current = command;
        pendingSeekRef.current = null;

        try {
          await player.seekTo(clampTime(seconds, status.duration));
        } catch {
          // Si el salto falla, se reproduce desde la posición actual.
        }

        // Otra orden (pausa o un nuevo salto) pudo invalidar esta reproducción.
        if (!mountedRef.current || command !== commandRef.current) {
          return;
        }

        pendingPlayRef.current = false;
        player.play();
        return;
      }

      await load(seconds);
    },
    [load, loading, localUri, player, source, status.duration],
  );

  /** Pausa y cancela cualquier reproducción pendiente de una carga en curso. */
  const pause = useCallback(() => {
    commandRef.current += 1;
    pendingPlayRef.current = false;
    pendingSeekRef.current = null;

    try {
      player.pause();
    } catch {
      // Al desmontar, expo-audio puede haber liberado ya el player (y con ello detenido el audio).
    }
  }, [player]);

  /** Mueve la posición sin cambiar el estado de reproducción. Solo actúa si está cargado. */
  const seekTo = useCallback(
    (seconds: number) => {
      if (!localUri || !status.isLoaded) {
        return;
      }

      void player.seekTo(clampTime(seconds, status.duration));
    },
    [localUri, player, status.duration, status.isLoaded],
  );

  const toggle = useCallback(async () => {
    if (!source) {
      return;
    }

    // Durante la descarga/carga hay una reproducción en cola: el mismo botón la cancela.
    if (loading) {
      pause();
      return;
    }

    if (localUri && status.playing) {
      setErrorState({ sourceId: source.id, message: null });
      pause();
      return;
    }

    await play();
  }, [loading, localUri, pause, play, source, status.playing]);

  const progress =
    status.duration > 0 ? Math.max(0, Math.min(1, status.currentTime / status.duration)) : 0;

  return {
    toggle,
    play,
    playFrom,
    pause,
    seekTo,
    /** true cuando la fuente actual está cargada en el player (se puede hacer seek). */
    isReady,
    isPlaying: status.playing,
    isLoading: loading,
    isBuffering: status.isBuffering,
    currentTime: status.currentTime,
    duration: status.duration,
    progress,
    error,
  };
}

export type ProtectedAudioPlayback = ReturnType<typeof useProtectedAudioPlayback>;
