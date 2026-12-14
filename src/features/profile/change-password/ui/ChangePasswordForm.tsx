import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Lock } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';

import { useAuth } from '@/entities/user';
import { getErrorMessage } from '@/shared/api';
import { colors, spacing } from '@/shared/theme';
import { Button, InlineAlert, Input } from '@/shared/ui';

import {
  changePasswordSchema,
  useChangePassword,
  type ChangePasswordFormValues,
} from '../model';

export function ChangePasswordForm() {
  const { signOut } = useAuth();
  const mutation = useChangePassword();

  const { control, handleSubmit, reset } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const submit = handleSubmit((values) => {
    mutation.mutate(values, {
      onSuccess: () => {
        reset();
        Alert.alert(
          'Contraseña actualizada',
          'Tu contraseña se cambió correctamente. Por seguridad, debes iniciar sesión de nuevo.',
          [{ text: 'Aceptar' }],
        );
        // El backend revocó todas las sesiones (refresh tokens): se cierra la sesión local.
        void signOut();
      },
    });
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="currentPassword"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="none"
            autoComplete="current-password"
            autoCorrect={false}
            error={error?.message}
            label="Contraseña actual"
            leftIcon={<Lock color={colors.textMuted} size={18} />}
            maxLength={128}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Tu contraseña actual"
            returnKeyType="next"
            secureTextEntry
            textContentType="password"
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="newPassword"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="none"
            autoComplete="new-password"
            autoCorrect={false}
            error={error?.message}
            hint="Mínimo 8 caracteres."
            label="Nueva contraseña"
            leftIcon={<KeyRound color={colors.textMuted} size={18} />}
            maxLength={128}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Crea una contraseña segura"
            returnKeyType="next"
            secureTextEntry
            textContentType="newPassword"
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="none"
            autoComplete="new-password"
            autoCorrect={false}
            error={error?.message}
            label="Confirmar nueva contraseña"
            leftIcon={<KeyRound color={colors.textMuted} size={18} />}
            maxLength={128}
            onBlur={onBlur}
            onChangeText={onChange}
            onSubmitEditing={() => {
              void submit();
            }}
            placeholder="Repite la nueva contraseña"
            returnKeyType="done"
            secureTextEntry
            textContentType="newPassword"
            value={value}
          />
        )}
      />

      <InlineAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />

      <Button
        fullWidth
        label="Cambiar contraseña"
        loading={mutation.isPending}
        onPress={() => {
          void submit();
        }}
        variant="secondary"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg,
  },
});
