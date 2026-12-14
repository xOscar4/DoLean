/**
 * Estados del trabajo de corrección. Coinciden con los de `GET /jobs/{id}`;
 * se declaran aquí para no importar tipos de otra entity del mismo nivel (FSD).
 */
export type CorrectionJobStatus = 'pending' | 'processing' | 'completed' | 'failed';

// --- DTO (snake_case, límite HTTP) ---

export interface CorrectionEditDto {
  note_id: string;
  target_midi: number;
}

export interface AutoCorrectionDto {
  scale: AutoCorrectionScale;
  tonic?: string;
  mode?: 'major' | 'minor';
  min_shift_cents: number;
}

/** El backend exige `edits` (manual) **o** `auto` (por escala), nunca ambos. */
export interface CreateCorrectionRequestDto {
  analysis_id: string;
  edits?: CorrectionEditDto[];
  auto?: AutoCorrectionDto;
  strength: number;
  transition_ms: number;
  retune_speed_ms: number | null;
  humanize: number;
  output_format: 'wav';
}

export interface CorrectionStartDto {
  correction_request_id: string;
  job_id: string;
  status: CorrectionJobStatus;
  status_url: string;
  /** URL pública del worker (plan gratuito de Render); `null` si no aplica. */
  worker_wake_url?: string | null;
}

// --- Modelo del cliente (camelCase) ---

export interface CorrectionEdit {
  noteId: string;
  targetMidi: number;
}

export type AutoCorrectionScale = 'detected' | 'chromatic' | 'custom';

/** Corrección automática: el servidor elige el objetivo de cada nota según la escala. */
export interface AutoCorrection {
  scale: AutoCorrectionScale;
  tonic?: string;
  mode?: 'major' | 'minor';
  /** No se tocan las notas que ya están a menos de estos cents (0–100). */
  minShiftCents: number;
}

/** Parámetros de síntesis comunes a ambos modos (rangos del contrato). */
export interface CorrectionSettings {
  /** 0–1: 1 lleva cada nota al objetivo; 0.5 corrige la mitad de la desviación. */
  strength: number;
  /** 0–300 ms de transición suave entre notas. */
  transitionMs: number;
  /** `null` = natural (conserva vibrato y deriva); 0–30 ms = efecto Auto-Tune. */
  retuneSpeedMs: number | null;
  /** 0–1: corrige menos los desvíos pequeños. */
  humanize: number;
}

export type CorrectionMode =
  | { kind: 'manual'; edits: CorrectionEdit[] }
  | { kind: 'auto'; auto: AutoCorrection };

export interface CreateCorrectionInput {
  analysisId: string;
  mode: CorrectionMode;
  settings: CorrectionSettings;
}

export interface CorrectionStart {
  correctionRequestId: string;
  jobId: string;
  status: CorrectionJobStatus;
  statusUrl: string;
  /** Solo URLs http(s) válidas; `null` si el backend no la envía. */
  workerWakeUrl: string | null;
}

/**
 * Seguimiento local de una corrección solicitada. Se guarda en AsyncStorage
 * (no es un dato sensible) para recuperar el seguimiento al volver a la pantalla.
 * `edits` es opcional: permite "Intentar de nuevo" con la selección anterior.
 */
/**
 * Envío cuyo resultado no se conoce: se guarda ANTES del POST y solo se borra con
 * un 202 (pasa a `CorrectionTracking`) o con un rechazo seguro (4xx). Si no llegó
 * respuesta (red, timeout, cierre de la app) o fue un 5xx, el servidor pudo haber
 * creado la corrección: el reenvío queda bloqueado hasta comprobarlo.
 */
export interface UnconfirmedCorrection {
  analysisId: string;
  audioFileId: string;
  sentAt: string;
  /** Selección manual enviada; vacía en modo automático. */
  edits: CorrectionEdit[];
  /** Configuración automática enviada; ausente en modo manual. */
  auto?: AutoCorrection;
}

/**
 * Campos de `GET /audio-files/{id}/versions` y `GET /versions/{id}` que usa el cliente
 * (lista simple, sin sobre). La clave interna de almacenamiento se omite a propósito:
 * es un detalle del servidor y nunca se muestra.
 */
export interface CorrectionVersionDto {
  id: string;
  source_audio_file_id: string;
  correction_request_id: string | null;
  content_type: string;
  size_bytes: number | null;
  created_at: string;
}

export interface CorrectionVersion {
  id: string;
  sourceAudioFileId: string;
  correctionRequestId: string | null;
  contentType: string;
  sizeBytes: number | null;
  createdAt: string;
}

export interface CorrectionTracking {
  analysisId: string;
  audioFileId: string;
  correctionRequestId: string;
  jobId: string;
  createdAt: string;
  edits?: CorrectionEdit[];
  /** Presente si la corrección se pidió en modo automático. */
  auto?: AutoCorrection;
  /** Se guarda para seguir despertando al worker al volver a la pantalla. No es un secreto. */
  workerWakeUrl?: string;
}
