import { storageKeys } from '@/shared/config';
import {
  getJson,
  getSessionEpoch,
  isSessionActive,
  removeStoredValue,
  removeStoredValuesByPrefix,
  setJson,
} from '@/shared/lib';

import type {
  AutoCorrection,
  CorrectionEdit,
  CorrectionTracking,
  UnconfirmedCorrection,
} from './types';
import { parseWorkerWakeUrl } from './worker-wake-url';

type Listener = (analysisId: string) => void;

const listeners = new Set<Listener>();

/**
 * Copia en memoria del último valor conocido. Si AsyncStorage fallara al escribir
 * (setJson no lanza), el seguimiento sigue vigente durante la sesión y el envío
 * permanece bloqueado: así no se duplican solicitudes.
 */
const memory = new Map<string, CorrectionTracking | null>();

/** Sube al limpiar la sesión: invalida lecturas y escrituras que ya estaban en curso. */
let generation = 0;

function keyFor(analysisId: string): string {
  return `${storageKeys.correctionTrackingPrefix}${analysisId}`;
}

function emit(analysisId: string): void {
  listeners.forEach((listener) => listener(analysisId));
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function readEdits(value: unknown): CorrectionEdit[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const edits = value.filter(
    (item): item is CorrectionEdit =>
      Boolean(item) &&
      typeof item === 'object' &&
      isString((item as CorrectionEdit).noteId) &&
      typeof (item as CorrectionEdit).targetMidi === 'number',
  );

  return edits.length > 0 ? edits : undefined;
}

function readAuto(value: unknown): AutoCorrection | undefined {
  if (!value || typeof value !== 'object') {
    return undefined;
  }

  const raw = value as Record<string, unknown>;
  const scale = raw.scale;

  if (
    (scale !== 'detected' && scale !== 'chromatic' && scale !== 'custom') ||
    typeof raw.minShiftCents !== 'number'
  ) {
    return undefined;
  }

  return {
    scale,
    minShiftCents: raw.minShiftCents,
    tonic: isString(raw.tonic) ? raw.tonic : undefined,
    mode: raw.mode === 'major' || raw.mode === 'minor' ? raw.mode : undefined,
  };
}

/** Valida la forma del valor guardado; cualquier dato corrupto se trata como inexistente. */
function parseTracking(value: unknown, analysisId: string): CorrectionTracking | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;

  if (
    raw.analysisId !== analysisId ||
    !isString(raw.audioFileId) ||
    !isString(raw.correctionRequestId) ||
    !isString(raw.jobId) ||
    !isString(raw.createdAt)
  ) {
    return null;
  }

  return {
    analysisId,
    audioFileId: raw.audioFileId,
    correctionRequestId: raw.correctionRequestId,
    jobId: raw.jobId,
    createdAt: raw.createdAt,
    edits: readEdits(raw.edits),
    auto: readAuto(raw.auto),
    workerWakeUrl: parseWorkerWakeUrl(raw.workerWakeUrl) ?? undefined,
  };
}

export async function getCorrectionTracking(
  analysisId: string,
): Promise<CorrectionTracking | null> {
  if (memory.has(analysisId)) {
    return memory.get(analysisId) ?? null;
  }

  const expectedGeneration = generation;
  const expectedEpoch = getSessionEpoch();

  // getJson ya devuelve null si el JSON está corrupto o AsyncStorage falla.
  const stored = await getJson<unknown>(keyFor(analysisId));

  // La sesión se limpió mientras se leía: no repuebla la memoria con datos viejos.
  if (expectedGeneration !== generation || expectedEpoch !== getSessionEpoch()) {
    return null;
  }

  const tracking = parseTracking(stored, analysisId);
  memory.set(analysisId, tracking);
  return tracking;
}

export async function saveCorrectionTracking(tracking: CorrectionTracking): Promise<void> {
  const expectedGeneration = generation;
  const expectedEpoch = getSessionEpoch();

  // Sin sesión activa no se guarda nada que pertenezca al usuario anterior.
  if (!isSessionActive()) {
    return;
  }

  memory.set(tracking.analysisId, tracking);
  await setJson(keyFor(tracking.analysisId), tracking);

  if (
    expectedGeneration !== generation ||
    expectedEpoch !== getSessionEpoch() ||
    !isSessionActive()
  ) {
    memory.set(tracking.analysisId, null);
    await removeStoredValue(keyFor(tracking.analysisId));
    return;
  }

  emit(tracking.analysisId);
}

export async function removeCorrectionTracking(analysisId: string): Promise<void> {
  if (!isSessionActive()) {
    return;
  }

  memory.set(analysisId, null);
  await removeStoredValue(keyFor(analysisId));
  emit(analysisId);
}

// --- Envío sin confirmar (mismo patrón: memoria + AsyncStorage + aviso a suscriptores) ---

const unconfirmedMemory = new Map<string, UnconfirmedCorrection | null>();

function unconfirmedKeyFor(analysisId: string): string {
  return `${storageKeys.correctionUnconfirmedPrefix}${analysisId}`;
}

function parseUnconfirmed(value: unknown, analysisId: string): UnconfirmedCorrection | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const edits = readEdits(raw.edits);
  const auto = readAuto(raw.auto);

  // Un envío válido es manual (con edits) o automático (con auto).
  if (
    raw.analysisId !== analysisId ||
    !isString(raw.audioFileId) ||
    !isString(raw.sentAt) ||
    (!edits && !auto)
  ) {
    return null;
  }

  return { analysisId, audioFileId: raw.audioFileId, sentAt: raw.sentAt, edits: edits ?? [], auto };
}

export async function getUnconfirmedCorrection(
  analysisId: string,
): Promise<UnconfirmedCorrection | null> {
  if (unconfirmedMemory.has(analysisId)) {
    return unconfirmedMemory.get(analysisId) ?? null;
  }

  const expectedGeneration = generation;
  const expectedEpoch = getSessionEpoch();

  const stored = await getJson<unknown>(unconfirmedKeyFor(analysisId));

  if (expectedGeneration !== generation || expectedEpoch !== getSessionEpoch()) {
    return null;
  }

  const unconfirmed = parseUnconfirmed(stored, analysisId);
  unconfirmedMemory.set(analysisId, unconfirmed);
  return unconfirmed;
}

export async function saveUnconfirmedCorrection(unconfirmed: UnconfirmedCorrection): Promise<void> {
  const expectedGeneration = generation;
  const expectedEpoch = getSessionEpoch();

  if (!isSessionActive()) {
    return;
  }

  unconfirmedMemory.set(unconfirmed.analysisId, unconfirmed);
  await setJson(unconfirmedKeyFor(unconfirmed.analysisId), unconfirmed);

  if (
    expectedGeneration !== generation ||
    expectedEpoch !== getSessionEpoch() ||
    !isSessionActive()
  ) {
    unconfirmedMemory.set(unconfirmed.analysisId, null);
    await removeStoredValue(unconfirmedKeyFor(unconfirmed.analysisId));
    return;
  }

  emit(unconfirmed.analysisId);
}

export async function removeUnconfirmedCorrection(analysisId: string): Promise<void> {
  if (!isSessionActive()) {
    return;
  }

  unconfirmedMemory.set(analysisId, null);
  await removeStoredValue(unconfirmedKeyFor(analysisId));
  emit(analysisId);
}

/**
 * Elimina el seguimiento de correcciones y los envíos sin confirmar: mapas en
 * memoria y claves de AsyncStorage. Si el almacenamiento falla, la memoria queda
 * limpia igualmente y la app no se bloquea.
 */
export async function clearCorrectionSessionData(): Promise<void> {
  const affected = new Set<string>(memory.keys());
  unconfirmedMemory.forEach((_value, analysisId) => {
    affected.add(analysisId);
  });

  generation += 1;
  memory.clear();
  unconfirmedMemory.clear();

  const [trackingKeys, unconfirmedKeys] = await Promise.all([
    removeStoredValuesByPrefix(storageKeys.correctionTrackingPrefix),
    removeStoredValuesByPrefix(storageKeys.correctionUnconfirmedPrefix),
  ]);

  trackingKeys.forEach((key) => {
    affected.add(key.slice(storageKeys.correctionTrackingPrefix.length));
  });
  unconfirmedKeys.forEach((key) => {
    affected.add(key.slice(storageKeys.correctionUnconfirmedPrefix.length));
  });

  affected.forEach(emit);
}

export function subscribeCorrectionTracking(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
