import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { KeyRound, LogIn, Mail, MailCheck, RefreshCw } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import {
  AUTH_CODE_LENGTH,
  extractLinkToken,
  resendVerificationRequest,
  useAuth,
} from '@/entities/user';
import { normalizeApiError } from '@/shared/api';
import { colors, spacing } from '@/shared/theme';
import { Button, InlineAlert, Input, LoadingState } from '@/shared/ui';

import { useResendCooldown, verifyEmailSchema, type VerifyEmailFormValues } from '../model';

type Notice = { tone: 'danger' | 'info' | 'success'; message: string } | null;

/**
 * Verificación del correo. Acepta el código de 6 dígitos que llega por correo y, si la
 * pantalla se abre desde el enlace (dolean://verify-email?token=…), verifica el token
 * automáticamente. En ambos casos el backend devuelve una sesión y la navegación protegida
 * lleva al usuario a la aplicación.
 */
export function VerifyEmailForm() {
  const params = useLocalSearchParams<{ email?: string; token?: string; sent?: string }>();
  const { verifyEmail } = useAuth();
  const initialEmail = typeof params.email === 'string' ? params.email.trim() : '';
  const linkToken = typeof params.token === 'string' ? extractLinkToken(params.token) : '';

  const [notice, setNotice] = useState<Notice>(null);
  const [alreadyVerified, setAlreadyVerified] = useState(false);
  const [verifyingLink, setVerifyingLink] = useState(Boolean(linkToken));
  const [isResending, setIsResending] = useState(false);
  const linkAttempted = useRef(false);
  const cooldown = useResendCooldown(params.sent === '1');

  const {
    control,
    getValues,
    handleSubmit,
    trigger,
    formState: { isSubmitting },
  } = useForm<VerifyEmailFormValues>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { email: initialEmail, code: '' },
  });

  const handleError = useCallback((error: unknown) => {
    const appError = normalizeApiError(error);
    if (appError.code === 'email_already_verified') {
      setAlreadyVerified(true);
      setNotice({ tone: 'info', message: appError.message });
      return;
    }
    setNotice({ tone: 'danger', message: appError.message });
  }, []);

  useEffect(() => {
    // Solo se intenta una vez por apertura del enlace.
    if (!linkToken || linkAttempted.current) {
      return;
    }
    linkAttempted.current = true;
    verifyEmail({ token: linkToken })
      .catch(handleError)
      .finally(() => setVerifyingLink(false));
  }, [handleError, linkToken, verifyEmail]);

  const submit = handleSubmit(async (values) => {
    setNotice(null);
    try {
      await verifyEmail({ email: values.email, code: values.code });
    } catch (error) {
      handleError(error);
    }
  });

  const resend = async () => {
    const emailValid = await trigger('email');
    if (!emailValid) {
      return;
    }
    setIsResending(true);
    setNotice(null);
    try {
      const response = await resendVerificationRequest({ email: getValues('email') });
      setNotice({ tone: 'success', message: response.message });
      cooldown.restart();
    } catch (error) {
      handleError(error);
    } finally {
      setIsResending(false);
    }
  };

  if (verifyingLink) {
    return <LoadingState message="Verificando tu correo…" />;
  }

  if (alreadyVerified) {
    return (
      <View style={styles.form}>
        <InlineAlert message={notice?.message} tone="info" />
        <Button
          fullWidth
          icon={<LogIn color={colors.onPrimary} size={18} />}
          label="Ir a iniciar sesión"
          onPress={() => router.replace('/login')}
          size="lg"
        />
      </View>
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
        name="code"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoComplete="one-time-code"
            error={error?.message}
            hint="Revisa tu bandeja de entrada y la carpeta de spam. El código caduca en 30 minutos."
            keyboardType="number-pad"
            label="Código de verificación"
            leftIcon={<KeyRound color={colors.textMuted} size={18} />}
            maxLength={AUTH_CODE_LENGTH}
            onBlur={onBlur}
            onChangeText={(text) => onChange(text.replace(/\D/g, ''))}
            onSubmitEditing={() => {
              void submit();
            }}
            placeholder="123456"
            returnKeyType="done"
            textContentType="oneTimeCode"
            value={value}
          />
        )}
      />

      <InlineAlert message={notice?.message} tone={notice?.tone} />

      <Button
        fullWidth
        icon={<MailCheck color={colors.onPrimary} size={18} />}
        label="Verificar correo"
        loading={isSubmitting}
        onPress={() => {
          void submit();
        }}
        size="lg"
        style={styles.submit}
      />

      <Button
        disabled={!cooldown.canResend || isSubmitting}
        fullWidth
        icon={<RefreshCw color={colors.text} size={18} />}
        label={cooldown.canResend ? 'Reenviar código' : `Reenviar código (${cooldown.secondsLeft} s)`}
        loading={isResending}
        onPress={() => {
          void resend();
        }}
        size="md"
        variant="secondary"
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
});
