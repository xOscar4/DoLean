import { z } from 'zod';

import {
  extractLinkToken,
  isAuthCode,
  isLinkToken,
  type ResetPasswordInput,
} from '@/entities/user';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * `code` acepta el código de 6 dígitos del correo (en ese caso el correo es obligatorio) o el
 * token largo del enlace, suelto o dentro del enlace completo.
 */
export const resetPasswordSchema = z
  .object({
    email: z.string().trim(),
    code: z
      .string()
      .trim()
      .min(1, 'Ingresa el código de recuperación'),
    newPassword: z
      .string()
      .min(8, 'La nueva contraseña debe tener al menos 8 caracteres')
      .max(128, 'La nueva contraseña no puede exceder los 128 caracteres'),
    confirmPassword: z
      .string()
      .min(1, 'Confirma tu nueva contraseña'),
  })
  .superRefine((data, ctx) => {
    if (isAuthCode(data.code)) {
      if (!EMAIL_PATTERN.test(data.email)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Ingresa el correo al que llegó el código',
          path: ['email'],
        });
      }
    } else if (!isLinkToken(data.code)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Escribe el código de 6 dígitos o pega el enlace completo del correo',
        path: ['code'],
      });
    }
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        message: 'Las contraseñas no coinciden',
        path: ['confirmPassword'],
      });
    }
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

/** Construye la solicitud según lo que escribió el usuario: código + correo o token del enlace. */
export function buildResetPasswordInput(values: ResetPasswordFormValues): ResetPasswordInput {
  if (isAuthCode(values.code)) {
    return { email: values.email, code: values.code, new_password: values.newPassword };
  }
  return { token: extractLinkToken(values.code), new_password: values.newPassword };
}
