import { z } from 'zod';

export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(1, 'El código o token de recuperación es obligatorio'),
    newPassword: z
      .string()
      .min(8, 'La nueva contraseña debe tener al menos 8 caracteres')
      .max(128, 'La nueva contraseña no puede exceder los 128 caracteres'),
    confirmPassword: z
      .string()
      .min(1, 'Confirma tu nueva contraseña'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
