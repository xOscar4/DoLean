import { useCallback, useRef, useState } from 'react';

import { useStartAnalysis, useUploadAudioFile, type AudioFile } from '@/entities/audio';
import { downloadVersionFile, type CorrectionVersion } from '@/entities/correction';
import { getErrorMessage } from '@/shared/api';

export type AnalyzeVersionStage = 'downloading' | 'uploading' | 'starting';

export interface AnalyzeVersionInput {
  version: CorrectionVersion;
  /** Grabación de la que salió la versión: aporta el proyecto y el nombre base. */
  sourceAudioFile: AudioFile;
  /** Número de la versión (1 = la más antigua), solo para el nombre del archivo. */
  versionNumber: number;
}

/** El backend limita el nombre a 255 caracteres; se deja margen para el sufijo. */
const MAX_BASE_NAME = 200;

/** `mi_cancion.mp3` + versión 2 → `mi_cancion (corregida 2).wav`. */
export function buildVersionFileName(originalFilename: string, versionNumber: number): string {
  const base = originalFilename.replace(/\.[^./\\]+$/, '').slice(0, MAX_BASE_NAME) || 'audio';
  return `${base} (corregida ${versionNumber}).wav`;
}

/**
 * "Analizar esta versión": el backend solo analiza y corrige grabaciones, no versiones.
 * Mientras no exista un endpoint para promover una versión, el cliente la descarga
 * (con Bearer) y la sube como grabación nueva del mismo proyecto, y después inicia su
 * análisis. Devuelve el id del análisis creado, o `null` si algo falló (ver `error`).
 */
export function useAnalyzeVersion() {
  const upload = useUploadAudioFile();
  const startAnalysis = useStartAnalysis();
  const [stage, setStage] = useState<AnalyzeVersionStage | null>(null);
  const [uploadRatio, setUploadRatio] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const runningRef = useRef(false);
  // version.id → grabación ya subida. Si falla el inicio del análisis, reintentar
  // no vuelve a subir el archivo (evita duplicados en el proyecto).
  const uploadedRef = useRef<Record<string, string>>({});

  const analyze = useCallback(
    async ({ version, sourceAudioFile, versionNumber }: AnalyzeVersionInput) => {
      if (runningRef.current) {
        return null;
      }

      runningRef.current = true;
      setError(null);

      try {
        let audioFileId = uploadedRef.current[version.id];

        if (!audioFileId) {
          setStage('downloading');
          const uri = await downloadVersionFile(version);

          setStage('uploading');
          setUploadRatio(0);
          const created = await upload.mutateAsync({
            projectId: sourceAudioFile.projectId,
            input: {
              uri,
              name: buildVersionFileName(sourceAudioFile.originalFilename, versionNumber),
              mimeType: version.contentType || 'audio/wav',
              size: version.sizeBytes,
              durationSeconds: sourceAudioFile.durationSeconds,
            },
            onProgress: (progress) => setUploadRatio(progress.ratio),
          });
          audioFileId = created.id;
          uploadedRef.current[version.id] = audioFileId;
        }

        setStage('starting');
        const result = await startAnalysis.mutateAsync(audioFileId);
        return result.analysisId;
      } catch (analyzeError) {
        setError(getErrorMessage(analyzeError));
        return null;
      } finally {
        runningRef.current = false;
        setStage(null);
        setUploadRatio(null);
      }
    },
    [startAnalysis, upload],
  );

  return { analyze, stage, uploadRatio, error, isRunning: stage !== null };
}
