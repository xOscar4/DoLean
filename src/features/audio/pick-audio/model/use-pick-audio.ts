import * as DocumentPicker from 'expo-document-picker';
import { useCallback } from 'react';

import type { SelectedAudioFile } from '@/entities/audio';

import { inferAudioMimeType } from '../../config/audio.config';

export function usePickAudio() {
  return useCallback(async (): Promise<SelectedAudioFile | null> => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3'],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const asset = result.assets[0];
    const name = asset.name || `audio-${Date.now()}.wav`;

    return {
      uri: asset.uri,
      name,
      mimeType: asset.mimeType || inferAudioMimeType(name),
      size: asset.size ?? null,
      durationSeconds: null,
    };
  }, []);
}
