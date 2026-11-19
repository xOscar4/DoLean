import { z } from 'zod';

export const projectFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'El nombre del proyecto es obligatorio')
    .max(160, 'El nombre no puede superar los 160 caracteres'),
  description: z
    .string()
    .trim()
    .max(2_000, 'La descripción no puede superar los 2000 caracteres')
    .optional(),
});

export type ProjectFormValues = z.infer<typeof projectFormSchema>;
