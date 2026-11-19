import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { downloadAudioFile, type AudioFile } from '@/entities/audio';
import { getErrorMessage } from '@/shared/api';

interface LoadedSource {
  audioFileId: string | null;
  uri: string | null;
}

interface PlaybackError {
  audioFileId: string | null;
  message: string | null;
}

export function useAudioFilePlayback(audioFile?: AudioFile | null) {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [loaded, setLoaded] = useState<LoadedSource>({ audioFileId: null, uri: null });
  const [errorState, setErrorState] = useState<PlaybackError>({
    audioFileId: null,
    message: null,
  });
  const [loading, setLoading] = useState(false);
  const pendingPlayRef = useRef(false);

  const localUri = audioFile && loaded.audioFileId === audioFile.id ? loaded.uri : null;
  const error = audioFile && errorState.audioFileId === audioFile.id ? errorState.message : null;

  useEffect(() => {
    if (!localUri || !pendingPlayRef.current || !status.isLoaded) {
      return;
    }

    pendingPlayRef.current = false;
    player.play();
  }, [localUri, player, status.isLoaded]);

  const toggle = useCallback(async () => {
    if (!audioFile || loading) {
      return;
    }

    setErrorState({ audioFileId: audioFile.id, message: null });

    if (localUri) {
      if (status.playing) {
        player.pause();
        return;
      }

      if (status.duration > 0 && status.currentTime >= status.duration - 0.15) {
        void player.seekTo(0);
      }

      player.play();
      return;
    }

    setLoading(true);

    try {
      const uri = await downloadAudioFile(audioFile);
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
      pendingPlayRef.current = true;
      player.replace({ uri });
      setLoaded({ audioFileId: audioFile.id, uri });
    } catch (playbackError) {
      setErrorState({
        audioFileId: audioFile.id,
        message: getErrorMessage(playbackError),
      });
    } finally {
      setLoading(false);
    }
  }, [audioFile, loading, localUri, player, status.currentTime, status.duration, status.playing]);

  const progress =
    status.duration > 0 ? Math.max(0, Math.min(1, status.currentTime / status.duration)) : 0;

  return {
    toggle,
    isPlaying: status.playing,
    isLoading: loading,
    isBuffering: status.isBuffering,
    currentTime: status.currentTime,
    duration: status.duration,
    progress,
    error,
  };
}
