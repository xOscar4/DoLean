import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  RotateCcw,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { isAuthCode, resetPasswordRequest, verifyResetCodeRequest } from '@/entities/user';
import { getErrorMessage, normalizeApiError } from '@/shared/api';
import { colors, spacing } from '@/shared/theme';
import { AppText, Button, Card, InlineAlert, Input } from '@/shared/ui';

import {
  buildResetPasswordInput,
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '../model';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ResetPasswordForm() {
  const params = useLocalSearchParams<{ token?: string; email?: string }>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Con ?token= la pantalla se abrió desde el enlace del correo: no hace falta pedir el código.
  const initialToken = typeof params.token === 'string' ? params.token.trim() : '';
  const initialEmail = typeof params.email === 'string' ? params.email.trim() : '';
  const fromLink = initialToken.length > 0;

  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
    reset,
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: initialEmail,
      code: initialToken,
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (initialToken) {
      setValue('code', initialToken);
    }
  }, [initialToken, setValue]);

  // Comprobación anticipada del código de 6 dígitos (no lo consume): avisa antes de escribir
  // la nueva contraseña si el código es incorrecto o venció.
  const watchedEmail = useWatch({ control, name: 'email' });
  const watchedCode = useWatch({ control, name: 'code' });
  const normalizedEmail = watchedEmail.trim().toLowerCase();
  const normalizedCode = watchedCode.trim();
  const canCheckCode = !fromLink && isAuthCode(normalizedCode) && EMAIL_PATTERN.test(normalizedEmail);
  const codeQuery = useQuery({
    queryKey: ['auth', 'reset-code-check', normalizedEmail, normalizedCode],
    queryFn: () => verifyResetCodeRequest({ email: normalizedEmail, code: normalizedCode }),
    enabled: canCheckCode,
    retry: false,
    staleTime: 60_000,
    gcTime: 60_000,
  });
  const codeError = codeQuery.error ? normalizeApiError(codeQuery.error) : null;
  // Solo un 400 `invalid_code` (o `valid: false`) es un "no" seguro; otros errores no bloquean.
  const currentCheck: { state: 'checking' | 'valid' | 'invalid'; message?: string } | null =
    !canCheckCode
      ? null
      : codeQuery.isFetching
        ? { state: 'checking' }
        : codeQuery.data
          ? { state: codeQuery.data.valid ? 'valid' : 'invalid', message: codeQuery.data.message }
          : codeError?.code === 'invalid_code'
            ? { state: 'invalid', message: codeError.message }
            : null;
  const codeIsInvalid = currentCheck?.state === 'invalid';

  const submit = handleSubmit(async (values) => {
    if (codeIsInvalid) {
      return;
    }

    setServerError(null);

    try {
      await resetPasswordRequest(buildResetPasswordInput(values));
      // SB-001: Contraseña restablecida con éxito. No se inicia sesión automáticamente ni se guardan tokens.
      reset();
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
            ¡Contraseña restablecida!
          </AppText>
          <AppText
            align="center"
            color={colors.textSecondary}
            style={styles.successMessage}
            variant="body"
          >
            ¡Contraseña restablecida con éxito! Ya puedes iniciar sesión con tu nueva contraseña.
          </AppText>
        </View>

        <Card style={styles.successInfoCard} variant="soft">
          <AppText color={colors.textMuted} style={styles.successInfoText} variant="caption">
            Tus sesiones activas anteriores han sido cerradas por seguridad. Inicia sesión con tus nuevas credenciales.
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
      {fromLink ? (
        <InlineAlert
          message="Abriste el enlace de recuperación del correo. Define tu nueva contraseña."
          tone="info"
        />
      ) : (
        <>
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
            name="code"
            render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
              <Input
                autoCapitalize="none"
                autoComplete="one-time-code"
                autoCorrect={false}
                error={error?.message}
                hint="Escribe el código de 6 dígitos del correo. También puedes pegar el enlace completo."
                label="Código de recuperación"
                leftIcon={<KeyRound color={colors.textMuted} size={18} />}
                onBlur={onBlur}
                onChangeText={onChange}
                placeholder="123456"
                returnKeyType="next"
                textContentType="oneTimeCode"
                value={value}
              />
            )}
          />

          {currentCheck?.state === 'checking' ? (
            <AppText color={colors.textMuted} variant="caption">
              Comprobando el código...
            </AppText>
          ) : null}
          {currentCheck?.state === 'valid' ? (
            <InlineAlert message="Código correcto. Ahora define tu nueva contraseña." tone="success" />
          ) : null}
          {codeIsInvalid ? (
            <InlineAlert
              message={`${currentCheck?.message ?? 'Código incorrecto o vencido'}. Revisa el correo o pide un código nuevo.`}
              tone="warning"
            />
          ) : null}
        </>
      )}

      <Controller
        control={control}
        name="newPassword"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="none"
            autoComplete="new-password"
            error={error?.message}
            hint="Mínimo 8 caracteres."
            label="Nueva contraseña"
            leftIcon={<Lock color={colors.textMuted} size={18} />}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Ingresa tu nueva contraseña"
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
            label="Confirmar nueva contraseña"
            leftIcon={<Lock color={colors.textMuted} size={18} />}
            onBlur={onBlur}
            onChangeText={onChange}
            onSubmitEditing={() => {
              void submit();
            }}
            placeholder="Repite tu nueva contraseña"
            returnKeyType="done"
            secureTextEntry
            textContentType="newPassword"
            value={value}
          />
        )}
      />

      <InlineAlert message={serverError} />

      <Button
        disabled={codeIsInvalid}
        fullWidth
        icon={<RotateCcw color={colors.onPrimary} size={18} />}
        label="Restablecer contraseña"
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
