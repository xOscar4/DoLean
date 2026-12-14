import type { AxiosProgressEvent } from 'axios';
import { Platform } from 'react-native';

import { apiClient, downloadProtectedFile } from '@/shared/api';
import { endpoints } from '@/shared/config';

import type {
  Analysis,
  AnalysisDto,
  AnalysisKey,
  AnalysisKeyDto,
  AnalysisKeyParams,
  KeyInfo,
  KeyInfoDto,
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
    tuningScore: dto.tuning_score ?? null,
    scoreLabel: dto.score_label ?? null,
    meanAbsCents: dto.mean_abs_cents ?? null,
    inTuneRatio: dto.in_tune_ratio ?? null,
    scoredNotes: dto.scored_notes ?? null,
    keyLabel: dto.key_label ?? null,
    keyConfidence: dto.key_confidence ?? null,
    notes: Array.isArray(dto.notes) ? dto.notes.map(mapNote) : [],
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

function mapKeyInfo(dto: KeyInfoDto): KeyInfo {
  return {
    tonic: dto.tonic,
    mode: dto.mode,
    label: dto.label,
    confidence: dto.confidence,
    scale: Array.isArray(dto.scale) ? dto.scale : [],
  };
}

function mapAnalysisKey(dto: AnalysisKeyDto): AnalysisKey {
  return {
    analysisId: dto.analysis_id,
    detected: dto.detected ? mapKeyInfo(dto.detected) : null,
    used: dto.used ? mapKeyInfo(dto.used) : null,
    margin: dto.margin,
    alternatives: Array.isArray(dto.alternatives) ? dto.alternatives.map(mapKeyInfo) : [],
    histogram: Array.isArray(dto.histogram)
      ? dto.histogram.map((item) => ({ pitchClass: item.pitch_class, weight: item.weight }))
      : [],
    suggestions: Array.isArray(dto.suggestions)
      ? dto.suggestions.map((item) => ({
          noteId: item.note_id,
          targetMidi: item.target_midi,
          targetNote: item.target_note,
          shiftCents: item.shift_cents,
          inScale: item.in_scale,
        }))
      : [],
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
      headers: { 'Content-Type': 'multipart/form-data' },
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

/**
 * `GET /analyses/{id}/key`: tonalidad detectada, histograma y nota objetivo sugerida por nota
 * según la escala elegida (`detected`, `chromatic` o `custom` con `tonic` y `mode`).
 */
export async function fetchAnalysisKey(
  analysisId: string,
  params: AnalysisKeyParams,
  signal?: AbortSignal,
): Promise<AnalysisKey> {
  const { data } = await apiClient.get<AnalysisKeyDto>(endpoints.analyses.key(analysisId), {
    signal,
    params:
      params.scale === 'custom'
        ? { scale: params.scale, tonic: params.tonic, mode: params.mode }
        : { scale: params.scale },
  });
  return mapAnalysisKey(data);
}

export async function fetchProcessingJob(jobId: string): Promise<ProcessingJob> {
  const { data } = await apiClient.get<ProcessingJobDto>(endpoints.jobs.detail(jobId));
  return mapJob(data);
}

function sanitizeFileName(value: string, fallback: string): string {
  const cleaned = value.replace(/[^\w.\-() ]+/g, '_').trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Descarga la grabación original a la caché local para reproducirla, guardarla o compartirla.
 * El endpoint exige autenticación, por eso no se usa la URL directamente en el player.
 */
export async function downloadAudioFile(audioFile: AudioFile): Promise<string> {
  const fileName = `${audioFile.id}-${sanitizeFileName(
    audioFile.originalFilename,
    `${audioFile.id}.wav`,
  )}`;

  return downloadProtectedFile(endpoints.audioFiles.download(audioFile.id), fileName);
}
