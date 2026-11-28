export const storageKeys = {
  userSnapshot: '@dolean/user-snapshot',
  authTokens: 'dolean.auth.tokens',
  projects: '@dolean/projects-cache',
  lastOpenedProject: '@dolean/last-opened-project',
  analysisLinks: '@dolean/analysis-links',
  // Prefijo: la clave final añade el analysisId. Solo IDs de seguimiento, nunca tokens.
  correctionTrackingPrefix: '@dolean/correction-tracking/',
  // Envío de corrección sin respuesta confirmada del servidor (clave + analysisId).
  correctionUnconfirmedPrefix: '@dolean/correction-unconfirmed/',
} as const;

