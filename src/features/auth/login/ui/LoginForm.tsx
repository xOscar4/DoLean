import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { ArrowRight, Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/entities/user';
import { getErrorMessage } from '@/shared/api';
import { colors } from '@/shared/theme';
import { AppText, Button, InlineAlert, Input } from '@/shared/ui';

import { loginSchema, type LoginFormValues } from '../model';

export function LoginForm() {
  const { signIn } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async (values) => {
    setServerError(null);

    try {
      await signIn(values.email, values.password);
    } catch (error) {
      setServerError(getErrorMessage(error));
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

      <Button
        fullWidth
        icon={<ArrowRight color={colors.onPrimary} size={18} />}
        label="Iniciar sesión"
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
    gap: 16,
  },
  passwordGroup: {
    gap: 8,
  },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    paddingHorizontal: 2,
  },
  submit: {
    marginTop: 4,
  },
});
