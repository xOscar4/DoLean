import AsyncStorage from '@react-native-async-storage/async-storage';

export async function getJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function setJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Persisting a non-critical preference must never break the session.
  }
}

export async function removeStoredValue(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Best-effort cleanup.
  }
}

/**
 * Elimina todas las claves que empiezan por `prefix` y devuelve las que borró.
 * Se usa para los datos guardados con una clave por entidad (seguimiento de
 * correcciones); si el almacenamiento falla devuelve una lista vacía.
 */
export async function removeStoredValuesByPrefix(prefix: string): Promise<string[]> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const matching = keys.filter((key) => key.startsWith(prefix));

    if (matching.length > 0) {
      await AsyncStorage.multiRemove(matching);
    }

    return matching;
  } catch {
    return [];
  }
}
