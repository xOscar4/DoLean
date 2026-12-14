import { useCallback, useRef, useState } from 'react';

import { useStartAnalysis, useUploadAudioFile, type SelectedAudioFile } from '@/entities/audio';
import type { Project, ProjectFormValues } from '@/entities/project';
import { useCreateProject } from '@/features/project';
import { getErrorMessage } from '@/shared/api';

export type QuickRecordStage = 'creating' | 'uploading' | 'starting';

export interface QuickRecordResult {
  project: Project;
  analysisId: string;
}

/**
 * Grabación rápida: crea el proyecto, sube la grabación y lanza su análisis.
 * Los pasos ya completados se recuerdan para que un reintento no duplique el
 * proyecto ni el audio si falla un paso intermedio (p. ej. se corta la conexión).
 */
export function useQuickRecordSave() {
  const createProject = useCreateProject();
  const upload = useUploadAudioFile();
  const startAnalysis = useStartAnalysis();
  const [stage, setStage] = useState<QuickRecordStage | null>(null);
  const [uploadRatio, setUploadRatio] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const runningRef = useRef(false);
  // Progreso de la grabación actual: proyecto creado y audio subido.
  const doneRef = useRef<{ fileUri: string; project?: Project; audioFileId?: string } | null>(
    null,
  );

  const save = useCallback(
    async (file: SelectedAudioFile, values: ProjectFormValues) => {
      if (runningRef.current) {
        return null;
      }

      runningRef.current = true;
      setError(null);

      if (doneRef.current?.fileUri !== file.uri) {
        doneRef.current = { fileUri: file.uri };
      }
      const done = doneRef.current;

      try {
        if (!done.project) {
          setStage('creating');
          done.project = await createProject.mutateAsync(values);
        }

        if (!done.audioFileId) {
          setStage('uploading');
          setUploadRatio(0);
          const created = await upload.mutateAsync({
            projectId: done.project.id,
            input: file,
            onProgress: (progress) => setUploadRatio(progress.ratio),
          });
          done.audioFileId = created.id;
        }

        setStage('starting');
        const result = await startAnalysis.mutateAsync(done.audioFileId);
        doneRef.current = null;
        return { project: done.project, analysisId: result.analysisId } satisfies QuickRecordResult;
      } catch (saveError) {
        setError(getErrorMessage(saveError));
        return null;
      } finally {
        runningRef.current = false;
        setStage(null);
        setUploadRatio(null);
      }
    },
    [createProject, startAnalysis, upload],
  );

  /** Al descartar la grabación se olvida el progreso guardado. */
  const reset = useCallback(() => {
    doneRef.current = null;
    setError(null);
  }, []);

  /** true si el proyecto ya se creó en un intento anterior (el formulario ya no aplica). */
  const projectCreated = (file: SelectedAudioFile | null) =>
    Boolean(file && doneRef.current?.fileUri === file.uri && doneRef.current.project);

  return { save, reset, stage, uploadRatio, error, isSaving: stage !== null, projectCreated };
}
