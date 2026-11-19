import * as Sharing from 'expo-sharing';

import { downloadAudioFile, type AudioFile } from '@/entities/audio';
import { AppError } from '@/shared/api';

/**
 * Descriptor genérico de un archivo protegido que se puede guardar o compartir.
 * `download` lo descarga (con autenticación) a la caché y devuelve su URI local.
 */
export interface ExportableFile {
  /** Nombre con el que se guarda en la carpeta elegida (Android). */
  fileName: string;
  contentType: string;
  download: () => Promise<string>;
  /** Título de la hoja del sistema al compartir. */
  shareDialogTitle: string;
  /** Título de la hoja del sistema al guardar en iOS/web ("Guardar en Archivos"). */
  saveDialogTitle: string;
}

/** Descriptor de la grabación original, con los mismos nombres y textos de siempre. */
export function toExportableAudioFile(audioFile: AudioFile): ExportableFile {
  return {
    fileName: audioFile.originalFilename.replace(/[\/]/g, '_') || `${audioFile.id}.wav`,
    contentType: audioFile.contentType,
    download: () => downloadAudioFile(audioFile),
    shareDialogTitle: 'Compartir grabación',
    saveDialogTitle: 'Guardar grabación',
  };
}

/**
 * Descarga el archivo (con autenticación) y abre la hoja del sistema.
 * Se usa tanto para "Compartir" como para "Descargar" en iOS/web,
 * donde el usuario elige "Guardar en Archivos".
 */
export async function shareFile(file: ExportableFile, dialogTitle: string): Promise<void> {
  const available = await Sharing.isAvailableAsync();

  if (!available) {
    throw new AppError('Este dispositivo no permite compartir archivos.', {
      code: 'sharing_unavailable',
    });
  }

  const uri = await file.download();
  await Sharing.shareAsync(uri, { dialogTitle, mimeType: file.contentType });
}
