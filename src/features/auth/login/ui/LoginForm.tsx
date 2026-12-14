import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { ArrowRight, Lock, Mail } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import { resendVerificationRequest, useAuth } from '@/entities/user';
import { normalizeApiError } from '@/shared/api';
import { colors, spacing } from '@/shared/theme';
import { AppText, Button, InlineAlert, Input } from '@/shared/ui';

import { loginSchema, type LoginFormValues } from '../model';

function formatWait(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) {
    return `${rest} s`;
  }
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}

/**
 * 429 `account_locked`: el backend bloquea la cuenta tras varios intentos fallidos y
 * envía `Retry-After` en segundos. Se cuenta hacia atrás y se desactiva el botón.
 */
function useLockCountdown() {
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (lockedUntil === null) {
      return;
    }

    const interval = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= lockedUntil) {
        setLockedUntil(null);
      }
    }, 1_000);
    return () => clearInterval(interval);
  }, [lockedUntil]);

  const remaining = lockedUntil === null ? 0 : Math.max(0, Math.ceil((lockedUntil - now) / 1_000));

  return {
    remaining,
    lock: (seconds: number) => {
      const current = Date.now();
      setNow(current);
      setLockedUntil(current + seconds * 1_000);
    },
  };
}

export function LoginForm() {
  const { signIn } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const lockCountdown = useLockCountdown();
  const isLocked = lockCountdown.remaining > 0;

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async (values) => {
    if (isLocked) {
      return;
    }

    setServerError(null);

    try {
      await signIn(values.email, values.password);
    } catch (error) {
      const appError = normalizeApiError(error);
      if (appError.code === 'email_not_verified') {
        // El código anterior pudo caducar: se pide uno nuevo y se abre la verificación.
        // El backend responde siempre igual y limita los envíos a uno por minuto.
        await resendVerificationRequest({ email: values.email }).catch(() => undefined);
        router.push({
          pathname: '/verify-email',
          params: { email: values.email.trim().toLowerCase(), sent: '1' },
        });
        return;
      }
      if (appError.code === 'account_locked' && appError.retryAfterSeconds) {
        lockCountdown.lock(appError.retryAfterSeconds);
      }
      setServerError(appError.message);
    }
  });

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

      <View style={styles.passwordGroup}>
        <Controller
          control={control}
          name="password"
          render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
            <Input
              autoCapitalize="none"
              autoComplete="current-password"
              error={error?.message}
              label="Contraseña"
              leftIcon={<Lock color={colors.textMuted} size={18} />}
              onBlur={onBlur}
              onChangeText={onChange}
              onSubmitEditing={() => {
                void submit();
              }}
              placeholder="Tu contraseña"
              returnKeyType="done"
              secureTextEntry
              textContentType="password"
              value={value}
            />
          )}
        />

        <View style={styles.forgotPasswordContainer}>
          <Link asChild href="/forgot-password">
            <Pressable accessibilityRole="link" hitSlop={8}>
              <AppText color={colors.primary} variant="caption">
                ¿Olvidaste tu contraseña?
              </AppText>
            </Pressable>
          </Link>
        </View>
      </View>

      <InlineAlert message={serverError} />
      {isLocked ? (
        <InlineAlert
          message={`Cuenta bloqueada temporalmente. Intenta de nuevo en ${formatWait(lockCountdown.remaining)}.`}
          tone="warning"
        />
      ) : null}

      <Button
        disabled={isLocked}
        fullWidth
        icon={<ArrowRight color={colors.onPrimary} size={18} />}
        label={isLocked ? `Espera ${formatWait(lockCountdown.remaining)}` : 'Iniciar sesión'}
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
  passwordGroup: {
    gap: spacing.sm,
  },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    paddingHorizontal: 2,
  },
  submit: {
    marginTop: 4,
  },
});
