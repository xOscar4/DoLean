export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type AudioOperationStatus = 'idle' | 'uploading' | ProcessingStatus | 'downloading' | 'correcting';

export interface AudioFileDto {
  id: string;
  project_id: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  duration_seconds: number | null;
  sample_rate: number | null;
  channels: number | null;
  normalized_sample_rate: number | null;
  normalized_channels: number | null;
  created_at: string;
  updated_at: string;
}

export interface AudioFileListEnvelope {
  items: AudioFileDto[];
  total: number;
  limit: number;
  offset: number;
}

export interface AudioFile {
  id: string;
  projectId: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  durationSeconds: number | null;
  sampleRate: number | null;
  channels: number | null;
  normalizedSampleRate: number | null;
  normalizedChannels: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteSegmentDto {
  id: string;
  analysis_id: string;
  segment_index: number;
  start_time: number;
  end_time: number;
  detected_midi: number | null;
  note_name: string | null;
  frequency_hz: number | null;
  deviation_cents: number | null;
  confidence: number | null;
}

export interface NoteSegment {
  id: string;
  analysisId: string;
  segmentIndex: number;
  startTime: number;
  endTime: number;
  detectedMidi: number | null;
  noteName: string | null;
  frequencyHz: number | null;
  deviationCents: number | null;
  confidence: number | null;
}

export interface AnalysisDto {
  id: string;
  audio_file_id: string;
  status: ProcessingStatus;
  sample_rate: number | null;
  duration_seconds: number | null;
  error_message: string | null;
  notes: NoteSegmentDto[];
  created_at: string;
  updated_at: string;
}

export interface Analysis {
  id: string;
  audioFileId: string;
  status: ProcessingStatus;
  sampleRate: number | null;
  durationSeconds: number | null;
  errorMessage: string | null;
  notes: NoteSegment[];
  createdAt: string;
  updatedAt: string;
}

export interface AnalysisStartDto {
  analysis_id: string;
  job_id: string;
  status: ProcessingStatus;
  analysis_url: string;
  status_url: string;
}

export interface AnalysisStart {
  analysisId: string;
  jobId: string;
  status: ProcessingStatus;
  analysisUrl: string;
  statusUrl: string;
}

export interface ProcessingJobDto {
  id: string;
  analysis_id: string | null;
  job_type: string;
  status: ProcessingStatus;
  celery_task_id: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProcessingJob {
  id: string;
  analysisId: string | null;
  jobType: string;
  status: ProcessingStatus;
  celeryTaskId: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteEdit { noteId: string; targetMidi: number; }
export interface CorrectionRequest { correctionRequestId: string; jobId: string; status: ProcessingStatus; }
export interface AudioVersionDto { id: string; audio_file_id: string; version_number: number; output_format: string; status: ProcessingStatus; created_at: string; updated_at: string; }
export interface AudioVersion { id: string; audioFileId: string; versionNumber: number; outputFormat: string; status: ProcessingStatus; createdAt: string; updatedAt: string; }

export interface SelectedAudioFile {
  uri: string;
  name: string;
  mimeType: string;
  size: number | null;
  durationSeconds: number | null;
}

export interface AudioUploadProgress {
  loaded: number;
  total: number;
  ratio: number;
}

export interface AnalysisLink {
  analysisId: string;
  createdAt: string;
}
