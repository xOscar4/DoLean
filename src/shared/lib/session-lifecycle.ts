export type SessionCleanupTask = () => Promise<void> | void;

/**
 * Época de la sesión local. Las operaciones que persisten datos de sesión la
 * capturan al empezar y descartan el resultado si cambió: así una escritura
 * lenta no revive los datos del usuario anterior después de la limpieza.
 */
let epoch = 0;

let active = false;

const cleanupTasks = new Set<SessionCleanupTask>();

/** Identificador de la sesión actual. Cambia al iniciarla y al terminarla. */
export function getSessionEpoch(): number {
  return epoch;
}

/** `true` mientras hay una sesión autenticada con la que guardar datos locales. */
export function isSessionActive(): boolean {
  return active;
}

/**
 * Marca el inicio de una sesión autenticada. Renueva la época para invalidar
 * cualquier operación que siguiera pendiente de la sesión anterior.
 */
export function beginSession(): void {
  epoch += 1;
  active = true;
}

/**
 * Registra una limpieza de datos asociados a la sesión. Los slices la usan para
 * limpiar sus mapas en memoria y su parte de AsyncStorage sin acoplarse entre sí.
 */
export function registerSessionCleanup(task: SessionCleanupTask): () => void {
  cleanupTasks.add(task);

  return () => {
    cleanupTasks.delete(task);
  };
}

/**
 * Cierra la sesión localmente: bloquea las escrituras pendientes, invalida la
 * época y ejecuta todas las limpiezas registradas. Nunca lanza; si una limpieza
 * falla, las demás se ejecutan igualmente.
 */
export async function endSession(): Promise<void> {
  epoch += 1;
  active = false;

  await Promise.allSettled(
    Array.from(cleanupTasks, (task) => Promise.resolve().then(task)),
  );
}
