import { z } from 'zod';

// Límites alineados con el backend: display_name ≤ 120 y bio ≤ 5000.
export const editProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(120, 'El nombre no puede superar los 120 caracteres'),
  bio: z
    .string()
    .trim()
    .max(5_000, 'La biografía no puede superar los 5000 caracteres'),
});

export type EditProfileFormValues = z.infer<typeof editProfileSchema>;
