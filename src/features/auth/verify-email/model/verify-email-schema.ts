import { z } from 'zod';

import { isAuthCode } from '@/entities/user';

export const verifyEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Ingresa tu correo electrónico')
    .email('Ingresa un correo electrónico válido'),
  code: z
    .string()
    .trim()
    .min(1, 'Ingresa el código de verificación')
    .refine(isAuthCode, 'El código tiene 6 dígitos'),
});

export type VerifyEmailFormValues = z.infer<typeof verifyEmailSchema>;
