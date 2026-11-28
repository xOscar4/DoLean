import { clearAnalysisLinks } from '@/entities/audio';
import { clearCorrectionSessionData } from '@/entities/correction';
import { registerSessionCleanup } from '@/shared/lib';

let registered = false;

/**
 * Compone la limpieza de la sesión con los stores que guardan datos locales del
 * usuario. Se registra desde `AppProviders` para que exista antes de cualquier
 * cierre de sesión, aunque el usuario no haya abierto esas pantallas todavía.
 */
export function registerSessionCleanups(): void {
  if (registered) {
    return;
  }

  registered = true;
  registerSessionCleanup(clearAnalysisLinks);
  registerSessionCleanup(clearCorrectionSessionData);
}
