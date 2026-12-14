export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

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
  // Puntuación y tonalidad calculadas por el backend. Opcionales: un servidor anterior
  // a la migración 0006/0007 no los envía y la UI debe mostrar "—".
  tuning_score?: number | null;
  score_label?: string | null;
  mean_abs_cents?: number | null;
  in_tune_ratio?: number | null;
  scored_notes?: number | null;
  key_tonic?: string | null;
  key_mode?: string | null;
  key_label?: string | null;
  key_confidence?: number | null;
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
  /** 0–100, ponderada por duración (backend). */
  tuningScore: number | null;
  /** Excelente, Muy bien, Bien, Regular o Por mejorar. */
  scoreLabel: string | null;
  meanAbsCents: number | null;
  /** Fracción del TIEMPO con |desviación| <= 20 cents (0–1). */
  inTuneRatio: number | null;
  scoredNotes: number | null;
  /** Tonalidad en español, p. ej. "Re menor". */
  keyLabel: string | null;
  /** Correlación con el perfil de Krumhansl (−1 a 1). */
  keyConfidence: number | null;
  notes: NoteSegment[];
  createdAt: string;
  updatedAt: string;
}

// --- Tonalidad y sugerencias: GET /analyses/{id}/key ---

export type KeyScaleOption = 'detected' | 'chromatic' | 'custom';
export type KeyMode = 'major' | 'minor';

export interface KeyInfoDto {
  tonic: string;
  mode: string;
  label: string;
  confidence: number;
  scale: string[];
}

export interface PitchClassWeightDto {
  pitch_class: string;
  weight: number;
}

export interface NoteTargetSuggestionDto {
  note_id: string;
  segment_index: number;
  start_time: number;
  end_time: number;
  detected_midi: number;
  note_name: string | null;
  deviation_cents: number | null;
  target_midi: number;
  target_note: string;
  shift_cents: number;
  in_scale: boolean;
}

export interface AnalysisKeyDto {
  analysis_id: string;
  detected: KeyInfoDto | null;
  used: KeyInfoDto | null;
  margin: number | null;
  alternatives: KeyInfoDto[];
  histogram: PitchClassWeightDto[];
  suggestions: NoteTargetSuggestionDto[];
}

export interface KeyInfo {
  tonic: string;
  mode: string;
  label: string;
  confidence: number;
  scale: string[];
}

export interface PitchClassWeight {
  pitchClass: string;
  weight: number;
}

export interface NoteTargetSuggestion {
  noteId: string;
  targetMidi: number;
  targetNote: string;
  shiftCents: number;
  inScale: boolean;
}

export interface AnalysisKey {
  analysisId: string;
  detected: KeyInfo | null;
  /** Escala aplicada a las sugerencias; `null` = cromática. */
  used: KeyInfo | null;
  margin: number | null;
  alternatives: KeyInfo[];
  histogram: PitchClassWeight[];
  suggestions: NoteTargetSuggestion[];
}

export interface AnalysisKeyParams {
  scale: KeyScaleOption;
  tonic?: string;
  mode?: KeyMode;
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
