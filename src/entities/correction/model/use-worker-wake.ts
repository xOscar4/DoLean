import { useEffect } from 'react';

import { wakeWorker } from '../api';

/** Intervalo entre llamadas: el backend también despierta al worker como máximo una vez por minuto. */
export const WORKER_WAKE_INTERVAL_MS = 60_000;
const WORKER_WAKE_TIMEOUT_MS = 15_000;

/**
 * Mientras `active` sea `true`, llama a `worker_wake_url` al empezar y luego cada minuto.
 * - No bloquea la interfaz: las llamadas se lanzan sin esperar su resultado.
 * - No solapa solicitudes: si la anterior sigue en curso, se omite el ciclo.
 * - Los errores (worker dormido, 502/503, sin red) se ignoran: se reintenta en el siguiente ciclo.
 * - Se detiene al desactivarse o al desmontar la pantalla, cancelando la llamada en curso.
 */
export function useWorkerWake(url: string | null | undefined, active: boolean): void {
  useEffect(() => {
    if (!active || !url) {
      return;
    }

    let cancelled = false;
    let inFlight: AbortController | null = null;

    const ping = () => {
      if (cancelled || inFlight) {
        return;
      }

      const controller = new AbortController();
      inFlight = controller;
      const timeout = setTimeout(() => controller.abort(), WORKER_WAKE_TIMEOUT_MS);

      wakeWorker(url, controller.signal)
        .catch(() => {
          // Sin respuesta todavía: el siguiente ciclo lo vuelve a intentar.
        })
        .finally(() => {
          clearTimeout(timeout);
          if (inFlight === controller) {
            inFlight = null;
          }
        });
    };

    ping();
    const interval = setInterval(ping, WORKER_WAKE_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
      inFlight?.abort();
    };
  }, [url, active]);
}
