import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileKeys, updateProfile, type Profile } from '@/entities/user';

import type { EditProfileFormValues } from './edit-profile-schema';

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation<Profile, unknown, EditProfileFormValues>({
    // Las cadenas vacías se envían como null para borrar el valor en el backend.
    mutationFn: (values) =>
      updateProfile({
        displayName: values.displayName.length > 0 ? values.displayName : null,
        bio: values.bio.length > 0 ? values.bio : null,
      }),
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.me(), profile);
    },
  });
}
