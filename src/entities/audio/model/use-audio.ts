import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  deleteAudioFile,
  fetchAnalysis,
  fetchAnalysisKey,
  fetchAudioFile,
  fetchAudioFiles,
  fetchProcessingJob,
  startAudioAnalysis,
  uploadAudioFile,
} from '../api';
import { removeAnalysisLink, setAnalysisLink } from './analysis-link-store';
import { audioKeys } from './query-keys';
import type {
  AnalysisKeyParams,
  AudioFile,
  AudioUploadProgress,
  ProcessingStatus,
  SelectedAudioFile,
} from './types';

function isActiveStatus(status?: ProcessingStatus): boolean {
  return status === 'pending' || status === 'processing';
}

export function useAudioFilesQuery(projectId?: string | null) {
  return useQuery({
    queryKey: audioKeys.list(projectId ?? 'unknown'),
    queryFn: ({ signal }) => fetchAudioFiles(projectId as string, signal),
    enabled: Boolean(projectId),
    staleTime: 15_000,
  });
}

export function useAudioFileQuery(audioFileId?: string | null) {
  return useQuery({
    queryKey: audioKeys.detail(audioFileId ?? 'unknown'),
    queryFn: () => fetchAudioFile(audioFileId as string),
    enabled: Boolean(audioFileId),
    staleTime: 30_000,
  });
}

export function useAnalysisQuery(analysisId?: string | null) {
  return useQuery({
    queryKey: audioKeys.analysis(analysisId ?? 'unknown'),
    queryFn: () => fetchAnalysis(analysisId as string),
    enabled: Boolean(analysisId),
    staleTime: 0,
    refetchInterval: (query) =>
      isActiveStatus(query.state.data?.status) ? 2_000 : false,
  });
}

/** Tonalidad y sugerencias del servidor. Solo tiene sentido con un análisis `completed`. */
export function useAnalysisKeyQuery(
  analysisId: string | null | undefined,
  params: AnalysisKeyParams,
  enabled = true,
) {
  return useQuery({
    queryKey: audioKeys.key(analysisId ?? 'unknown', params.scale, params.tonic, params.mode),
    queryFn: ({ signal }) => fetchAnalysisKey(analysisId as string, params, signal),
    enabled: Boolean(analysisId) && enabled,
    staleTime: 5 * 60_000,
  });
}

export function useProcessingJobQuery(jobId?: string | null) {
  return useQuery({
    queryKey: audioKeys.job(jobId ?? 'unknown'),
    queryFn: () => fetchProcessingJob(jobId as string),
    enabled: Boolean(jobId),
    staleTime: 0,
    refetchInterval: (query) =>
      isActiveStatus(query.state.data?.status) ? 2_000 : false,
  });
}

interface UploadAudioVariables {
  projectId: string;
  input: SelectedAudioFile;
  onProgress?: (progress: AudioUploadProgress) => void;
}

export function useUploadAudioFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, input, onProgress }: UploadAudioVariables) =>
      uploadAudioFile(projectId, input, onProgress),
    onSuccess: (audioFile) => {
      queryClient.invalidateQueries({ queryKey: audioKeys.list(audioFile.projectId) });
    },
  });
}

interface DeleteAudioVariables {
  audioFileId: string;
  projectId: string;
}

export function useDeleteAudioFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ audioFileId }: DeleteAudioVariables) => deleteAudioFile(audioFileId),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: audioKeys.list(variables.projectId) });
      queryClient.removeQueries({ queryKey: audioKeys.detail(variables.audioFileId) });
      void removeAnalysisLink(variables.audioFileId);
    },
  });
}

export function useStartAnalysis() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (audioFileId: string) => startAudioAnalysis(audioFileId),
    onSuccess: (result, audioFileId) => {
      void setAnalysisLink(audioFileId, {
        analysisId: result.analysisId,
        createdAt: new Date().toISOString(),
      });
      queryClient.invalidateQueries({ queryKey: audioKeys.analysis(result.analysisId) });
    },
  });
}

export type { AudioFile };
