/** Código de un solo uso que el backend envía por correo (verificación y recuperación). */
export const AUTH_CODE_LENGTH = 6;

const AUTH_CODE_PATTERN = /^\d{6}$/;

/** Longitud mínima que el backend exige al token largo del enlace del correo. */
export const LINK_TOKEN_MIN_LENGTH = 32;

export function isAuthCode(value: string): boolean {
  return AUTH_CODE_PATTERN.test(value.trim());
}

/**
 * Admite el token suelto o el enlace completo del correo (…?token=XYZ&email=…) y devuelve
 * solo el token, para que el usuario pueda pegar lo que copió del mensaje.
 */
export function extractLinkToken(value: string): string {
  const trimmed = value.trim();
  const match = /[?&]token=([^&#\s]+)/.exec(trimmed);
  if (!match) {
    return trimmed;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function isLinkToken(value: string): boolean {
  return extractLinkToken(value).length >= LINK_TOKEN_MIN_LENGTH;
}
