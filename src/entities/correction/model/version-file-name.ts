import type { CorrectionVersion } from './types';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Nombre legible para guardar o compartir una versión:
 * `dolean-corregida-YYYYMMDD-HHmm-<8 caracteres del id>.wav`, con la fecha de creación en
 * la hora local del teléfono. El sufijo evita colisiones entre versiones del mismo minuto.
 */
export function getVersionFileName(version: CorrectionVersion): string {
  const date = new Date(version.createdAt);

  if (Number.isNaN(date.getTime())) {
    return `dolean-corregida-${version.id}.wav`;
  }

  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours(),
  )}${pad(date.getMinutes())}`;

  return `dolean-corregida-${stamp}-${version.id.slice(0, 8)}.wav`;
}
