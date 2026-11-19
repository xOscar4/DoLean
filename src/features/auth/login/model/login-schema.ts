import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Ingresa tu correo electrónico')
    .email('Ingresa un correo electrónico válido'),
  password: z
    .string()
    .min(1, 'Ingresa tu contraseña')
    .max(128, 'La contraseña no puede superar los 128 caracteres'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
