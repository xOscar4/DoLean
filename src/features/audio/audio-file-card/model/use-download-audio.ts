import { Directory, File } from 'expo-file-system';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';

import type { AudioFile } from '@/entities/audio';
import { AppError, getErrorMessage } from '@/shared/api';

import { shareFile, toExportableAudioFile, type ExportableFile } from './share-audio-file';

function isPickerCancelled(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return code === 'ERR_PICKER_CANCELLED' || message.includes('cancel');
}

/**
 * Android: el usuario elige una carpeta con el Storage Access Framework
 * (`Directory.pickDirectoryAsync`) y allí se copia el archivo con `file.fileName`.
 * Devuelve el nombre de la carpeta, o `null` si el usuario canceló.
 */
async function saveToPickedDirectory(file: ExportableFile): Promise<string | null> {
  let directory: Directory;

  try {
    directory = await Directory.pickDirectoryAsync();
  } catch (pickError) {
    if (isPickerCancelled(pickError)) {
      return null;
    }

    throw new AppError('No pudimos abrir el selector de carpetas.', {
      code: 'directory_picker_failed',
    });
  }

  const cachedUri = await file.download();
  let target: File | null = null;

  try {
    target = directory.createFile(file.fileName, file.contentType);
    target.write(await new File(cachedUri).bytes());
  } catch {
    try {
      target?.delete();
    } catch {
      // Si no se pudo crear, no hay nada que limpiar.
    }

    throw new AppError('No pudimos guardar el audio en la carpeta elegida.', {
      code: 'audio_save_failed',
    });
  }

  return directory.name;
}

/** Guarda cualquier archivo descrito por `ExportableFile` (Android: SAF; iOS/web: hoja del sistema). */
export function useSaveFile(file?: ExportableFile | null) {
  const [downloading, setDownloading] = useState(false);
  // El error recuerda el archivo que lo produjo: al cambiar de archivo deja de mostrarse.
  const [failure, setFailure] = useState<{ file: ExportableFile | null; message: string } | null>(
    null,
  );

  const error = failure && failure.file === file ? failure.message : null;

  const download = useCallback(async () => {
    if (!file || downloading) {
      return;
    }

    setDownloading(true);
    setFailure(null);

    try {
      if (Platform.OS === 'android') {
        const folderName = await saveToPickedDirectory(file);

        if (folderName !== null) {
          Alert.alert('Audio descargado', `Audio guardado en "${folderName}".`);
        }
        return;
      }

      // iOS y web: la hoja del sistema permite "Guardar en Archivos".
      await shareFile(file, file.saveDialogTitle);
    } catch (downloadError) {
      setFailure({ file, message: getErrorMessage(downloadError) });
    } finally {
      setDownloading(false);
    }
  }, [file, downloading]);

  return { download, downloading, error };
}

/** Guardar la grabación original (misma API y textos que antes de S4.5). */
export function useDownloadAudio(audioFile?: AudioFile | null) {
  const file = useMemo(
    () => (audioFile ? toExportableAudioFile(audioFile) : null),
    [audioFile],
  );

  return useSaveFile(file);
}
