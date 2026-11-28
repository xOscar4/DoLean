import type { AxiosProgressEvent } from 'axios';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { apiClient, AppError, getAccessToken, getTokens, refreshSession } from '@/shared/api';
import { endpoints, env } from '@/shared/config';

import type {
  Analysis,
  AnalysisDto,
  AnalysisStart,
  AnalysisStartDto,
  AudioFile,
  AudioFileDto,
  AudioFileListEnvelope,
  AudioUploadProgress,
  NoteSegment,
  NoteSegmentDto,
  ProcessingJob,
  ProcessingJobDto,
  SelectedAudioFile,
  AudioVersion,
  AudioVersionDto,
  CorrectionRequest,
  NoteEdit,
  ProcessingStatus,
} from '../model/types';

function mapAudioFile(dto: AudioFileDto): AudioFile {
  return {
    id: dto.id,
    projectId: dto.project_id,
    originalFilename: dto.original_filename,
    contentType: dto.content_type,
    sizeBytes: dto.size_bytes,
    durationSeconds: dto.duration_seconds,
    sampleRate: dto.sample_rate,
    channels: dto.channels,
    normalizedSampleRate: dto.normalized_sample_rate,
    normalizedChannels: dto.normalized_channels,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

function mapNote(dto: NoteSegmentDto): NoteSegment {
  return {
    id: dto.id,
    analysisId: dto.analysis_id,
    segmentIndex: dto.segment_index,
    startTime: dto.start_time,
    endTime: dto.end_time,
    detectedMidi: dto.detected_midi,
    noteName: dto.note_name,
    frequencyHz: dto.frequency_hz,
    deviationCents: dto.deviation_cents,
    confidence: dto.confidence,
  };
}

function mapAnalysis(dto: AnalysisDto): Analysis {
  return {
    id: dto.id,
    audioFileId: dto.audio_file_id,
    status: dto.status,
    sampleRate: dto.sample_rate,
    durationSeconds: dto.duration_seconds,
    errorMessage: dto.error_message,
    notes: Array.isArray(dto.notes) ? dto.notes.map(mapNote) : [],
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

function mapAnalysisStart(dto: AnalysisStartDto): AnalysisStart {
  return {
    analysisId: dto.analysis_id,
    jobId: dto.job_id,
    status: dto.status,
    analysisUrl: dto.analysis_url,
    statusUrl: dto.status_url,
  };
}

function mapJob(dto: ProcessingJobDto): ProcessingJob {
  return {
    id: dto.id,
    analysisId: dto.analysis_id,
    jobType: dto.job_type,
    status: dto.status,
    celeryTaskId: dto.celery_task_id,
    errorMessage: dto.error_message,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export async function fetchAudioFiles(
  projectId: string,
  signal?: AbortSignal,
): Promise<AudioFile[]> {
  const { data } = await apiClient.get<AudioFileListEnvelope>(
    endpoints.audioFiles.list(projectId),
    { signal, params: { limit: 100 } },
  );

  return Array.isArray(data.items) ? data.items.map(mapAudioFile) : [];
}

export async function fetchAudioFile(audioFileId: string): Promise<AudioFile> {
  const { data } = await apiClient.get<AudioFileDto>(endpoints.audioFiles.detail(audioFileId));
  return mapAudioFile(data);
}

export async function uploadAudioFile(
  projectId: string,
  input: SelectedAudioFile,
  onProgress?: (progress: AudioUploadProgress) => void,
): Promise<AudioFile> {
  const formData = new FormData();

  if (Platform.OS === 'web') {
    const response = await fetch(input.uri);
    const blob = await response.blob();
    formData.append('upload', blob, input.name);
  } else {
    // React Native acepta un descriptor { uri, name, type } dentro de FormData.
    formData.append('upload', {
      uri: input.uri,
      name: input.name,
      type: input.mimeType,
    } as unknown as Blob);
  }

  const { data } = await apiClient.post<AudioFileDto>(
    endpoints.audioFiles.upload(projectId),
    formData,
    {
      timeout: 120_000,
      onUploadProgress: (event: AxiosProgressEvent) => {
        if (!onProgress) {
          return;
        }

        const total = event.total ?? input.size ?? 0;
        const loaded = event.loaded ?? 0;
        onProgress({
          loaded,
          total,
          ratio: total > 0 ? Math.min(1, loaded / total) : 0,
        });
      },
    },
  );

  return mapAudioFile(data);
}

export async function deleteAudioFile(audioFileId: string): Promise<void> {
  await apiClient.delete(endpoints.audioFiles.remove(audioFileId));
}

export async function startAudioAnalysis(audioFileId: string): Promise<AnalysisStart> {
  const { data } = await apiClient.post<AnalysisStartDto>(
    endpoints.audioFiles.startAnalysis(audioFileId),
  );

  return mapAnalysisStart(data);
}

export async function fetchAnalysis(analysisId: string): Promise<Analysis> {
  const { data } = await apiClient.get<AnalysisDto>(endpoints.analyses.detail(analysisId));
  return mapAnalysis(data);
}

export async function fetchAnalysisNotes(analysisId: string): Promise<NoteSegment[]> {
  const { data } = await apiClient.get<{ items?: NoteSegmentDto[] }>(
    endpoints.analyses.notes(analysisId),
  );

  return Array.isArray(data.items) ? data.items.map(mapNote) : [];
}

export async function createCorrection(audioFileId: string, analysisId: string, edits: NoteEdit[], outputFormat = 'wav'): Promise<CorrectionRequest> {
  const { data } = await apiClient.post<{ correction_request_id: string; job_id: string; status: ProcessingStatus }>(
    endpoints.corrections.create(audioFileId),
    { analysis_id: analysisId, edits: edits.map((edit) => ({ note_id: edit.noteId, target_midi: edit.targetMidi })), output_format: outputFormat },
  );
  return { correctionRequestId: data.correction_request_id, jobId: data.job_id, status: data.status };
}

export async function fetchVersions(audioFileId: string): Promise<AudioVersion[]> {
  const { data } = await apiClient.get<AudioVersionDto[] | { items?: AudioVersionDto[] }>(endpoints.versions.list(audioFileId));
  const items = Array.isArray(data) ? data : data.items ?? [];
  return items.map((item) => ({ id: item.id, audioFileId: item.audio_file_id, versionNumber: item.version_number, outputFormat: item.output_format, status: item.status, createdAt: item.created_at, updatedAt: item.updated_at }));
}

export async function fetchProcessingJob(jobId: string): Promise<ProcessingJob> {
  const { data } = await apiClient.get<ProcessingJobDto>(endpoints.jobs.detail(jobId));
  return mapJob(data);
}

function sanitizeFileName(value: string, fallback: string): string {
  const cleaned = value.replace(/[^\w.\-() ]+/g, '_').trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

async function getDownloadHeaders(): Promise<Record<string, string>> {
  const tokens = await getTokens();

  if (!tokens) {
    return {};
  }

  if (tokens.expiresAt <= Date.now() + 30_000) {
    await refreshSession();
  }

  const accessToken = await getAccessToken();
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

/**
 * Descarga la grabación original a la caché local para reproducirla o compartirla.
 * El endpoint exige autenticación, por eso no se usa la URL directamente en el player.
 */
export async function downloadAudioFile(audioFile: AudioFile): Promise<string> {
  const directory = new Directory(Paths.cache, 'dolean-audio');

  try {
    directory.create({ idempotent: true, intermediates: true });
  } catch {
    // Si ya existe, create con idempotent no debería fallar; continuamos igualmente.
  }

  const fileName = `${audioFile.id}-${sanitizeFileName(
    audioFile.originalFilename,
    `${audioFile.id}.wav`,
  )}`;
  const destination = new File(directory, fileName);

  if (destination.exists) {
    return destination.uri;
  }

  try {
    const headers = await getDownloadHeaders();
    const file = await File.downloadFileAsync(
      `${env.apiBaseUrl}${endpoints.audioFiles.download(audioFile.id)}`,
      destination,
      { headers, idempotent: true },
    );

    return file.uri;
  } catch {
    throw new AppError(
      'No pudimos descargar la grabación. Revisa tu conexión e inténtalo de nuevo.',
      { code: 'audio_download_failed' },
    );
  }
}
