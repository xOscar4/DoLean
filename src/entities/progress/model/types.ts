export type ProgressTrend = 'mejorando' | 'estable' | 'empeorando' | 'sin_datos';

// --- DTO (snake_case): GET /users/me/progress ---

export interface ProgressItemDto {
  analysis_id: string;
  audio_file_id: string;
  audio_filename: string;
  project_id: string;
  project_name: string;
  analyzed_at: string;
  duration_seconds: number | null;
  tuning_score: number;
  score_label: string | null;
  mean_abs_cents: number | null;
  in_tune_ratio: number | null;
  scored_notes: number | null;
}

export interface ProgressWeekDto {
  week_start: string;
  recordings: number;
  average_score: number;
  best_score: number;
}

export interface ProgressSummaryDto {
  recordings: number;
  average_score: number | null;
  best_score: number | null;
  latest_score: number | null;
  first_score: number | null;
  improvement: number | null;
  average_mean_abs_cents: number | null;
  trend: ProgressTrend;
}

export interface ProgressResponseDto {
  summary: ProgressSummaryDto;
  weekly: ProgressWeekDto[];
  items: ProgressItemDto[];
}

// --- Modelo del cliente (camelCase) ---

export interface ProgressItem {
  analysisId: string;
  audioFileId: string;
  audioFilename: string;
  projectId: string;
  projectName: string;
  analyzedAt: string;
  durationSeconds: number | null;
  tuningScore: number;
  scoreLabel: string | null;
  meanAbsCents: number | null;
  inTuneRatio: number | null;
}

export interface ProgressWeek {
  weekStart: string;
  recordings: number;
  averageScore: number;
  bestScore: number;
}

export interface ProgressSummary {
  recordings: number;
  averageScore: number | null;
  bestScore: number | null;
  latestScore: number | null;
  firstScore: number | null;
  improvement: number | null;
  averageMeanAbsCents: number | null;
  trend: ProgressTrend;
}

export interface Progress {
  summary: ProgressSummary;
  weekly: ProgressWeek[];
  /** Una entrada por audio (su análisis más reciente), de la más antigua a la más reciente. */
  items: ProgressItem[];
}

export interface ProgressParams {
  /** Solo los últimos N días; sin valor = todo el historial. */
  days?: number;
  projectId?: string;
}
