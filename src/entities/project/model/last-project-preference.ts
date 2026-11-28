import { storageKeys } from '@/shared/config';
import { getJson, setJson } from '@/shared/lib';

/**
 * Preferencias del último proyecto abierto, una entrada por cuenta:
 * `{ [correoNormalizado]: projectId }`.
 *
 * Se guardan todas las cuentas que usaron el dispositivo para que cada una
 * recupere su propio proyecto al volver. No es un dato de sesión: no se borra al
 * cerrar sesión, pero tampoco se mezcla entre cuentas.
 */
export type LastProjectPreferences = Record<string, string>;

function normalizeOwner(ownerKey: string): string {
  return ownerKey.trim().toLowerCase();
}

/** Formato anterior, con un solo registro `{ ownerKey, projectId }`. */
function parseLegacyPreference(value: Record<string, unknown>): LastProjectPreferences | null {
  if (typeof value.ownerKey !== 'string' || typeof value.projectId !== 'string') {
    return null;
  }

  const ownerKey = normalizeOwner(value.ownerKey);
  const projectId = value.projectId.trim();

  return ownerKey.length > 0 && projectId.length > 0 ? { [ownerKey]: projectId } : null;
}

/**
 * Valida el valor guardado. Descarta entradas corruptas y acepta el formato
 * anterior para no perder la preferencia ya guardada; cualquier dato inválido se
 * trata como inexistente.
 */
function parsePreferences(value: unknown): LastProjectPreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  const raw = value as Record<string, unknown>;

  // Formato anterior: un único registro, nunca un mapa de cuentas.
  if ('ownerKey' in raw || 'projectId' in raw) {
    return parseLegacyPreference(raw) ?? {};
  }

  const preferences: LastProjectPreferences = {};

  Object.entries(raw).forEach(([ownerKey, projectId]) => {
    const normalizedOwner = normalizeOwner(ownerKey);

    if (!normalizedOwner || typeof projectId !== 'string') {
      return;
    }

    const normalizedProjectId = projectId.trim();

    if (normalizedProjectId.length > 0) {
      preferences[normalizedOwner] = normalizedProjectId;
    }
  });

  return preferences;
}

async function readPreferences(): Promise<LastProjectPreferences> {
  return parsePreferences(await getJson<unknown>(storageKeys.lastOpenedProject));
}

/**
 * ID del último proyecto abierto por `ownerKey`, o `null` si esa cuenta no tiene
 * preferencia o si el dato guardado no es válido.
 */
export async function getLastProjectId(ownerKey: string): Promise<string | null> {
  const normalizedOwner = normalizeOwner(ownerKey);

  if (!normalizedOwner) {
    return null;
  }

  const preferences = await readPreferences();
  return preferences[normalizedOwner] ?? null;
}

/**
 * Guarda el ID del proyecto de la cuenta indicada sin tocar las preferencias de
 * las demás cuentas del dispositivo.
 */
export async function saveLastProjectId(ownerKey: string, projectId: string): Promise<void> {
  const normalizedOwner = normalizeOwner(ownerKey);
  const normalizedProjectId = projectId.trim();

  if (!normalizedOwner || !normalizedProjectId) {
    return;
  }

  const preferences = await readPreferences();

  await setJson<LastProjectPreferences>(storageKeys.lastOpenedProject, {
    ...preferences,
    [normalizedOwner]: normalizedProjectId,
  });
}
