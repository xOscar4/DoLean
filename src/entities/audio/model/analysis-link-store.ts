import type { AnalysisLink } from './types';
import { getJson, setJson } from '@/shared/lib';
import { storageKeys } from '@/shared/config';

type AnalysisLinkMap = Record<string, AnalysisLink>;

let links: AnalysisLinkMap | null = null;
let hydration: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

async function hydrate(): Promise<void> {
  if (links) {
    return;
  }

  if (!hydration) {
    hydration = getJson<AnalysisLinkMap>(storageKeys.analysisLinks)
      .then((stored) => {
        links = stored && typeof stored === 'object' ? stored : {};
      })
      .finally(() => {
        hydration = null;
      });
  }

  await hydration;
}

async function persist(): Promise<void> {
  await setJson(storageKeys.analysisLinks, links ?? {});
}

export async function getAnalysisLink(audioFileId: string): Promise<AnalysisLink | null> {
  await hydrate();
  return links?.[audioFileId] ?? null;
}

export async function setAnalysisLink(
  audioFileId: string,
  link: AnalysisLink,
): Promise<void> {
  await hydrate();
  links = { ...(links ?? {}), [audioFileId]: link };
  await persist();
  emit();
}

export async function removeAnalysisLink(audioFileId: string): Promise<void> {
  await hydrate();

  if (!links?.[audioFileId]) {
    return;
  }

  const next = { ...links };
  delete next[audioFileId];
  links = next;
  await persist();
  emit();
}

export function subscribeAnalysisLinks(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
