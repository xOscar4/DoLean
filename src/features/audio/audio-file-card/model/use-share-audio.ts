import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';

import { downloadAudioFile, type AudioFile } from '@/entities/audio';
import { getErrorMessage } from '@/shared/api';

export function useShareAudio(audioFile?: AudioFile | null) {
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const share = useCallback(async () => {
    if (!audioFile || sharing) {
      return;
    }

    setSharing(true);
    setError(null);

    try {
      const available = await Sharing.isAvailableAsync();

      if (!available) {
        setError('Este dispositivo no permite compartir archivos.');
        return;
      }

      const uri = await downloadAudioFile(audioFile);
      await Sharing.shareAsync(uri, {
        dialogTitle: 'Compartir grabación',
        mimeType: audioFile.contentType,
      });
    } catch (shareError) {
      setError(getErrorMessage(shareError));
    } finally {
      setSharing(false);
    }
  }, [audioFile, sharing]);

  return { share, sharing, error };
}
