import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { CheckCircle2, Lock, LogIn, Mail, UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { useAuth } from '@/entities/user';
import { getErrorMessage } from '@/shared/api';
import { colors, spacing } from '@/shared/theme';
import { AppText, Button, Card, InlineAlert, Input } from '@/shared/ui';

import { registerSchema, type RegisterFormValues } from '../model';

export function RegisterForm() {
  const { signUp } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
    reset,
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });

  const submit = handleSubmit(async (values) => {
    setServerError(null);

    try {
      const result = await signUp(values.email, values.password);
      reset();
      if (result.verification_required) {
        // El backend envió un código al correo: se continúa en la pantalla de verificación.
        router.replace({
          pathname: '/verify-email',
          params: { email: result.email, sent: '1' },
        });
        return;
      }
      // Sin verificación obligatoria, el usuario inicia sesión manualmente. Se muestra el
      // mensaje del backend, que indica en qué modo está (p. ej. «ya puedes iniciar sesión»).
      setSuccessMessage(result.message?.trim() ?? '');
      setIsSuccess(true);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  if (isSuccess) {
    return (
      <Animated.View entering={FadeInUp.duration(350)} style={styles.successContainer}>
        <View style={styles.successIconWrap}>
          <CheckCircle2 color={colors.success} size={42} />
        </View>

        <View style={styles.successTextWrap}>
          <AppText align="center" style={styles.successTitle} variant="subtitle">
            Cuenta creada
          </AppText>
          <AppText align="center" color={colors.textSecondary} style={styles.successMessage} variant="body">
            {successMessage || 'Ahora inicia sesión con tus credenciales para continuar.'}
          </AppText>
        </View>

        <Card style={styles.successInfoCard} variant="soft">
          <AppText color={colors.textMuted} style={styles.successInfoText} variant="caption">
            Tu cuenta ya está registrada en el servidor. Por seguridad, debes ingresar tus credenciales manualmente.
          </AppText>
        </Card>

        <Button
          fullWidth
          icon={<LogIn color={colors.onPrimary} size={18} />}
          label="Ir a iniciar sesión"
          onPress={() => router.replace('/login')}
          size="lg"
          style={styles.submit}
        />
      </Animated.View>
    );
  }

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="email"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            error={error?.message}
            keyboardType="email-address"
            label="Correo electrónico"
            leftIcon={<Mail color={colors.textMuted} size={18} />}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="tu@correo.com"
            returnKeyType="next"
            textContentType="emailAddress"
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="none"
            autoComplete="new-password"
            error={error?.message}
            hint="Mínimo 8 caracteres."
            label="Contraseña"
            leftIcon={<Lock color={colors.textMuted} size={18} />}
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
            error={error?.message}
            label="Confirmar contraseña"
            leftIcon={<Lock color={colors.textMuted} size={18} />}
            onBlur={onBlur}
            onChangeText={onChange}
            onSubmitEditing={() => {
              void submit();
            }}
            placeholder="Repite tu contraseña"
            returnKeyType="done"
            secureTextEntry
            textContentType="newPassword"
            value={value}
          />
        )}
      />

      <InlineAlert message={serverError} />

      <Button
        fullWidth
        icon={<UserPlus color={colors.onPrimary} size={18} />}
        label="Crear cuenta"
        loading={isSubmitting}
        onPress={() => {
          void submit();
        }}
        size="lg"
        style={styles.submit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg,
  },
  submit: {
    marginTop: 4,
  },
  successContainer: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: 10,
  },
  successIconWrap: {
    alignItems: 'center',
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
    borderRadius: 44,
    borderWidth: 1,
    height: 80,
    justifyContent: 'center',
    width: 80,
  },
  successTextWrap: {
    gap: spacing.sm,
    paddingHorizontal: 8,
  },
  successTitle: {
    color: colors.text,
  },
  successMessage: {
    lineHeight: 22,
  },
  successInfoCard: {
    padding: 14,
    width: '100%',
  },
  successInfoText: {
    textAlign: 'center',
  },
});
