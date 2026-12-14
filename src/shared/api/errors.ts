import { isAxiosError } from 'axios';

export interface ApiErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

interface AppErrorOptions {
  code?: string;
  status?: number;
  details?: unknown;
  retryAfterSeconds?: number;
}

export class AppError extends Error {
  readonly code: string;

  readonly status?: number;

  readonly details?: unknown;

  /** Cabecera `Retry-After` (segundos), p. ej. en 429 `account_locked`. */
  readonly retryAfterSeconds?: number;

  constructor(message: string, options: AppErrorOptions = {}) {
    super(message);
    this.name = 'AppError';
    this.code = options.code ?? 'unexpected_error';
    this.status = options.status;
    this.details = options.details;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

function readRetryAfter(value: unknown): number | undefined {
  const seconds = typeof value === 'string' || typeof value === 'number' ? Number(value) : Number.NaN;
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined;
}

const NETWORK_MESSAGE =
  'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';

function readEnvelope(data: unknown): ApiErrorEnvelope {
  if (!data || typeof data !== 'object') {
    return {};
  }

  const obj = data as Record<string, unknown>;

  if (obj.error && typeof obj.error === 'object') {
    return obj as ApiErrorEnvelope;
  }

  if (typeof obj.detail === 'string') {
    return {
      error: {
        message: obj.detail,
      },
    };
  }

  if (Array.isArray(obj.detail) && obj.detail.length > 0) {
    const first = obj.detail[0] as { msg?: string };
    if (typeof first?.msg === 'string') {
      return {
        error: {
          message: first.msg,
          details: obj.detail,
        },
      };
    }
  }

  if (typeof obj.message === 'string') {
    return {
      error: {
        message: obj.message,
      },
    };
  }

  return data as ApiErrorEnvelope;
}

function fallbackMessage(status?: number): string {
  if (!status) {
    return NETWORK_MESSAGE;
  }

  if (status === 400) {
    return 'La solicitud no es válida. Revisa los datos e inténtalo de nuevo.';
  }

  if (status === 401) {
    return 'Credenciales inválidas o tu sesión expiró.';
  }

  if (status === 403) {
    return 'No tienes permisos para realizar esta acción o la cuenta está desactivada.';
  }

  if (status === 404) {
    return 'No encontramos el recurso solicitado.';
  }

  if (status === 409) {
    return 'El correo ya está registrado.';
  }

  if (status === 422) {
    return 'Revisa los datos ingresados e inténtalo de nuevo.';
  }

  if (status === 429) {
    return 'Demasiados intentos seguidos. Espera unos minutos antes de volver a intentarlo.';
  }

  if (status >= 500) {
    return 'El servidor tuvo un problema. Inténtalo de nuevo en unos minutos.';
  }

  return 'Ocurrió un error inesperado.';
}

export function normalizeApiError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (isAxiosError(error)) {
    const status = error.response?.status;
    const envelope = readEnvelope(error.response?.data);
    const backendMessage = envelope.error?.message?.trim();
    // El backend también envía el código en la cabecera `X-Error-Code` (útil si el cuerpo no es JSON).
    const headerCode = error.response?.headers?.['x-error-code'];

    return new AppError(backendMessage && backendMessage.length > 0 ? backendMessage : fallbackMessage(status), {
      code:
        envelope.error?.code ??
        (typeof headerCode === 'string' && headerCode.length > 0 ? headerCode : undefined) ??
        (status ? `http_${status}` : 'network_error'),
      status,
      details: envelope.error?.details ?? error.response?.data,
      retryAfterSeconds: readRetryAfter(error.response?.headers?.['retry-after']),
    });
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new AppError(error.message, { code: 'unexpected_error' });
  }

  return new AppError(fallbackMessage(), { code: 'unexpected_error' });
}

export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}
