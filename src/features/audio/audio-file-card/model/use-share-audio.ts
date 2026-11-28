import { useCallback, useMemo, useState } from 'react';

import type { AudioFile } from '@/entities/audio';
import { getErrorMessage } from '@/shared/api';

import { shareFile, toExportableAudioFile, type ExportableFile } from './share-audio-file';

/** Comparte cualquier archivo descrito por `ExportableFile` con la hoja del sistema. */
export function useShareFile(file?: ExportableFile | null) {
  const [sharing, setSharing] = useState(false);
  // El error recuerda el archivo que lo produjo: al cambiar de archivo deja de mostrarse.
  const [failure, setFailure] = useState<{ file: ExportableFile | null; message: string } | null>(
    null,
  );

  const error = failure && failure.file === file ? failure.message : null;

  const share = useCallback(async () => {
    if (!file || sharing) {
      return;
    }

    setSharing(true);
    setFailure(null);

    try {
      await shareFile(file, file.shareDialogTitle);
    } catch (shareError) {
      setFailure({ file, message: getErrorMessage(shareError) });
    } finally {
      setSharing(false);
    }
  }, [file, sharing]);

  return { share, sharing, error };
}

/** Compartir la grabación original (misma API y textos que antes de S4.5). */
export function useShareAudio(audioFile?: AudioFile | null) {
  const file = useMemo(
    () => (audioFile ? toExportableAudioFile(audioFile) : null),
    [audioFile],
  );

  return useShareFile(file);
}
