import type { AnalysisLink } from './types';
import {
  getJson,
  getSessionEpoch,
  isSessionActive,
  removeStoredValue,
  setJson,
} from '@/shared/lib';
import { storageKeys } from '@/shared/config';

type AnalysisLinkMap = Record<string, AnalysisLink>;

let links: AnalysisLinkMap | null = null;
let hydration: Promise<void> | null = null;
/** Sube al limpiar: invalida hidrataciones y escrituras que ya estaban en curso. */
let generation = 0;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

async function hydrate(): Promise<void> {
  if (links) {
    return;
  }

  if (!hydration) {
    const startedAt = generation;
    hydration = getJson<AnalysisLinkMap>(storageKeys.analysisLinks)
      .then((stored) => {
        // La sesión se limpió mientras se leía: no revivas los datos anteriores.
        if (startedAt !== generation) {
          return;
        }

        links = stored && typeof stored === 'object' ? stored : {};
      })
      .finally(() => {
        if (startedAt === generation) {
          hydration = null;
        }
      });
  }

  await hydration;
}

async function persist(expectedGeneration: number, expectedEpoch: number): Promise<void> {
  if (expectedGeneration !== generation || expectedEpoch !== getSessionEpoch()) {
    return;
  }

  await setJson(storageKeys.analysisLinks, links ?? {});

  // La limpieza pudo ocurrir durante la escritura: borra lo recién guardado.
  if (expectedGeneration !== generation || expectedEpoch !== getSessionEpoch()) {
    await removeStoredValue(storageKeys.analysisLinks);
  }
}

export async function getAnalysisLink(audioFileId: string): Promise<AnalysisLink | null> {
  const expectedEpoch = getSessionEpoch();
  await hydrate();

  if (expectedEpoch !== getSessionEpoch()) {
    return null;
  }

  return links?.[audioFileId] ?? null;
}

export async function setAnalysisLink(
  audioFileId: string,
  link: AnalysisLink,
): Promise<void> {
  const expectedGeneration = generation;
  const expectedEpoch = getSessionEpoch();

  await hydrate();

  // Sin sesión (o con otra sesión) no se guardan vínculos del usuario anterior.
  if (
    !isSessionActive() ||
    expectedGeneration !== generation ||
    expectedEpoch !== getSessionEpoch()
  ) {
    return;
  }

  links = { ...(links ?? {}), [audioFileId]: link };
  await persist(expectedGeneration, expectedEpoch);

  if (expectedGeneration !== generation || expectedEpoch !== getSessionEpoch()) {
    return;
  }

  emit();
}

export async function removeAnalysisLink(audioFileId: string): Promise<void> {
  const expectedGeneration = generation;
  const expectedEpoch = getSessionEpoch();

  await hydrate();

  if (
    !isSessionActive() ||
    expectedGeneration !== generation ||
    expectedEpoch !== getSessionEpoch() ||
    !links?.[audioFileId]
  ) {
    return;
  }

  const next = { ...links };
  delete next[audioFileId];
  links = next;
  await persist(expectedGeneration, expectedEpoch);

  if (expectedGeneration !== generation || expectedEpoch !== getSessionEpoch()) {
    return;
  }

  emit();
}

/**
 * Elimina todos los vínculos de análisis, en memoria y en AsyncStorage. Se ejecuta
 * al cerrar la sesión para que otro usuario no herede los análisis del anterior.
 */
export async function clearAnalysisLinks(): Promise<void> {
  generation += 1;
  links = {};
  hydration = null;

  await removeStoredValue(storageKeys.analysisLinks);
  emit();
}

export function subscribeAnalysisLinks(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
