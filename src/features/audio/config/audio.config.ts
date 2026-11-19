import type { SelectedAudioFile } from '@/entities/audio';

export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
export const MAX_AUDIO_SECONDS = 180;
export const RECORDING_SAMPLE_RATE = 44_100;
export const RECORDING_CHANNELS = 1;
export const ALLOWED_AUDIO_EXTENSIONS = ['wav', 'mp3'] as const;
export const ALLOWED_AUDIO_MIME_TYPES = [
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'application/octet-stream',
] as const;

export function getAudioExtension(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

export function inferAudioMimeType(name: string): string {
  return getAudioExtension(name) === 'mp3' ? 'audio/mpeg' : 'audio/wav';
}

export function validateSelectedAudio(file: SelectedAudioFile): string | null {
  const extension = getAudioExtension(file.name);

  if (!ALLOWED_AUDIO_EXTENSIONS.includes(extension as (typeof ALLOWED_AUDIO_EXTENSIONS)[number])) {
    return 'El backend solo admite archivos WAV o MP3. Convierte tu archivo antes de subirlo.';
  }

  if (file.size !== null && file.size > MAX_AUDIO_BYTES) {
    return 'El archivo supera el límite de 50 MB permitido por el backend.';
  }

  if (file.durationSeconds !== null && file.durationSeconds > MAX_AUDIO_SECONDS) {
    return 'La grabación supera el límite de 3 minutos permitido por el backend.';
  }

  return null;
}
