import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import type { Profile } from '@/entities/user';
import { getErrorMessage } from '@/shared/api';
import { colors, spacing } from '@/shared/theme';
import { Button, InlineAlert, Input } from '@/shared/ui';

import { editProfileSchema, useUpdateProfile, type EditProfileFormValues } from '../model';

interface EditProfileFormProps {
  profile: Profile;
}

export function EditProfileForm({ profile }: EditProfileFormProps) {
  const mutation = useUpdateProfile();

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      displayName: profile.displayName ?? '',
      bio: profile.bio ?? '',
    },
  });

  const submit = handleSubmit((values) => {
    mutation.mutate(values, {
      onSuccess: (updated) => {
        // Se toman los valores guardados como nueva base del formulario.
        reset({ displayName: updated.displayName ?? '', bio: updated.bio ?? '' });
      },
    });
  });

  const showSuccess = mutation.isSuccess && !isDirty;

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="displayName"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="words"
            autoCorrect={false}
            error={error?.message}
            hint="Opcional. Así te verás dentro de DoLean."
            label="Nombre visible"
            maxLength={120}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Ej. Ana Pérez"
            returnKeyType="next"
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="bio"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="sentences"
            error={error?.message}
            hint="Opcional. Hasta 5000 caracteres."
            label="Biografía"
            maxLength={5_000}
            multiline
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Cuéntanos sobre ti y tu música"
            value={value}
          />
        )}
      />

      <InlineAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />
      <InlineAlert
        message={showSuccess ? 'Tu perfil se actualizó correctamente.' : null}
        tone="success"
      />

      <Button
        fullWidth
        icon={mutation.isPending ? undefined : <Check color={colors.onPrimary} size={18} />}
        label="Guardar perfil"
        loading={mutation.isPending}
        onPress={() => {
          void submit();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg,
  },
});
