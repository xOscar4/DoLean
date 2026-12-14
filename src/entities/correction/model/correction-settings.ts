import type { CorrectionSettings } from './types';

/** Valores por defecto del backend: corrección completa que conserva el vibrato. */
export const DEFAULT_CORRECTION_SETTINGS: CorrectionSettings = {
  strength: 1,
  transitionMs: 60,
  retuneSpeedMs: null,
  humanize: 0,
};
