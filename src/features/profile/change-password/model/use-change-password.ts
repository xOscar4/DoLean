import { useMutation } from '@tanstack/react-query';

import { changePassword } from '@/entities/user';

import type { ChangePasswordFormValues } from './change-password-schema';

export function useChangePassword() {
  return useMutation<void, unknown, ChangePasswordFormValues>({
    mutationFn: (values) =>
      changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
  });
}
