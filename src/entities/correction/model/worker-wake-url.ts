/**
 * Valida `worker_wake_url` antes de usarla: solo se aceptan URLs http(s) sin espacios.
 * Cualquier otro valor (vacío, esquema distinto, tipo incorrecto) se trata como ausente.
 */
export function parseWorkerWakeUrl(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const url = value.trim();
  return /^https?:\/\/[^\s/]+(\/\S*)?$/i.test(url) ? url : null;
}
