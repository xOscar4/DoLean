import {
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioStream,
  type AudioStreamBuffer,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

import type { SelectedAudioFile } from '@/entities/audio';

import {
  MAX_AUDIO_SECONDS,
  RECORDING_CHANNELS,
  RECORDING_SAMPLE_RATE,
} from '../../config/audio.config';
import { encodePcm16Wav, getPcm16DurationSeconds, trimPcmChunks } from './wav-encoder';

export type RecorderStatus =
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'stopping'
  | 'ready'
  | 'error';

export function useAudioRecorder() {
  const chunksRef = useRef<ArrayBuffer[]>([]);
  const sampleRateRef = useRef(RECORDING_SAMPLE_RATE);
  const channelsRef = useRef(RECORDING_CHANNELS);
  const startedAtRef = useRef(0);
  const isRecordingRef = useRef(false);
  const autoStopRef = useRef(false);

  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [file, setFile] = useState<SelectedAudioFile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleBuffer = useCallback((buffer: AudioStreamBuffer) => {
    if (!isRecordingRef.current) {
      return;
    }

    chunksRef.current.push(buffer.data);
    sampleRateRef.current = buffer.sampleRate;
    channelsRef.current = buffer.channels;
  }, []);

  const streamOptions = useMemo(
    () => ({
      channels: RECORDING_CHANNELS,
      encoding: 'int16' as const,
      sampleRate: RECORDING_SAMPLE_RATE,
      onBuffer: handleBuffer,
    }),
    [handleBuffer],
  );

  const { stream } = useAudioStream(streamOptions);

  const stop = useCallback(async () => {
    if (!isRecordingRef.current) {
      return;
    }

    isRecordingRef.current = false;
    setStatus('stopping');

    try {
      stream.stop();
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      }).catch(() => {});

      const sampleRate = sampleRateRef.current || RECORDING_SAMPLE_RATE;
      const channels = channelsRef.current || RECORDING_CHANNELS;
      // Nunca más de MAX_AUDIO_SECONDS: si no, la validación (y el backend) rechazarían la toma.
      const maxBytes = Math.floor(MAX_AUDIO_SECONDS * sampleRate) * channels * 2;
      const chunks = trimPcmChunks(chunksRef.current, maxBytes);
      const totalBytes = chunks.reduce((total, chunk) => total + chunk.byteLength, 0);

      if (totalBytes === 0) {
        throw new Error('empty_recording');
      }

      const durationSeconds = getPcm16DurationSeconds(totalBytes, sampleRate, channels);
      const wavBytes = encodePcm16Wav(chunks, sampleRate, channels);
      const fileName = `grabacion-${Date.now()}.wav`;
      const destination = new File(Paths.cache, fileName);

      destination.create({ overwrite: true });
      destination.write(wavBytes);

      setFile({
        uri: destination.uri,
        name: fileName,
        mimeType: 'audio/wav',
        size: wavBytes.byteLength,
        durationSeconds,
      });
      setStatus('ready');
      autoStopRef.current = false;
    } catch {
      setError(
        'No pudimos preparar la grabación. Intenta grabar nuevamente con el micrófono cerca.',
      );
      setStatus('error');
    }
  }, [stream]);

  const start = useCallback(async () => {
    setError(null);
    setFile(null);
    setElapsedMs(0);

    if (Platform.OS === 'web') {
      setError('La grabación con micrófono está disponible en Android y iOS.');
      setStatus('error');
      return;
    }

    setStatus('requesting');

    try {
      const permission = await requestRecordingPermissionsAsync();

      if (!permission.granted) {
        setError(
          'Necesitamos acceso al micrófono para grabar. Habilítalo en los ajustes del dispositivo.',
        );
        setStatus('error');
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      chunksRef.current = [];
      sampleRateRef.current = RECORDING_SAMPLE_RATE;
      channelsRef.current = RECORDING_CHANNELS;
      await stream.start();
      startedAtRef.current = Date.now();
      isRecordingRef.current = true;
      autoStopRef.current = false;
      setStatus('recording');
    } catch {
      setError(
        'No pudimos iniciar la grabación. Verifica que ninguna otra aplicación esté usando el micrófono.',
      );
      setStatus('error');
    }
  }, [stream]);

  const reset = useCallback(() => {
    if (isRecordingRef.current) {
      isRecordingRef.current = false;

      try {
        stream.stop();
      } catch {
        // El stream pudo liberarse al desmontar la vista.
      }
    }

    chunksRef.current = [];
    autoStopRef.current = false;
    setFile(null);
    setElapsedMs(0);
    setError(null);
    setStatus('idle');
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
  }, [stream]);

  useEffect(() => {
    if (status !== 'recording') {
      return;
    }

    const interval = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      setElapsedMs(elapsed);

      if (elapsed >= MAX_AUDIO_SECONDS * 1_000 && !autoStopRef.current) {
        autoStopRef.current = true;
        void stop();
      }
    }, 200);

    return () => clearInterval(interval);
  }, [status, stop]);

  useEffect(() => {
    return () => {
      if (isRecordingRef.current) {
        isRecordingRef.current = false;

        try {
          stream.stop();
        } catch {
          // El hook de expo-audio puede haber liberado el stream antes.
        }
      }
    };
  }, [stream]);

  return {
    status,
    elapsedMs,
    file,
    error,
    isRecording: status === 'recording',
    isBusy: status === 'requesting' || status === 'stopping',
    start,
    stop,
    reset,
    maxSeconds: MAX_AUDIO_SECONDS,
  };
}
