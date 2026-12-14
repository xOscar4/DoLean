import { zodResolver } from '@hookform/resolvers/zod';
import { router, type Href } from 'expo-router';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, Send } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { forgotPasswordRequest } from '@/entities/user';
import { getErrorMessage } from '@/shared/api';
import { colors, spacing } from '@/shared/theme';
import { AppText, Button, Card, InlineAlert, Input } from '@/shared/ui';

import { forgotPasswordSchema, type ForgotPasswordFormValues } from '../model';

export function ForgotPasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const submit = handleSubmit(async (values) => {
    setServerError(null);

    try {
      await forgotPasswordRequest({ email: values.email });
      setSubmittedEmail(values.email);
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
          <AppText align="center" variant="subtitle">
            Instrucciones enviadas
          </AppText>
          <AppText align="center" color={colors.textSecondary} style={styles.successMessage} variant="body">
            Si el correo <AppText color={colors.text} variant="bodyStrong">{submittedEmail}</AppText> está registrado, recibirás un mensaje con un código de 6 dígitos y un enlace para restablecer tu contraseña.
          </AppText>
        </View>

        <Card style={styles.tipCard} variant="soft">
          <AppText color={colors.textMuted} style={styles.tipText} variant="caption">
            En entorno de desarrollo local, puedes revisar el buzón de correo en Mailpit abriendo{' '}
            <AppText color={colors.info} variant="caption">http://localhost:8025</AppText>.
          </AppText>
        </Card>

        <View style={styles.actions}>
          <Button
            fullWidth
            icon={<KeyRound color={colors.onPrimary} size={18} />}
            label="Ingresar código de recuperación"
            onPress={() =>
              router.push({
                pathname: '/reset-password',
                params: { email: submittedEmail.trim().toLowerCase() },
              })
            }
            size="lg"
          />

          <Button
            fullWidth
            icon={<ArrowLeft color={colors.text} size={18} />}
            label="Volver a iniciar sesión"
            onPress={() => router.replace('/login' as Href)}
            size="md"
            variant="secondary"
          />
        </View>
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
            label="Correo electrónico registrado"
            leftIcon={<Mail color={colors.textMuted} size={18} />}
            onBlur={onBlur}
            onChangeText={onChange}
            onSubmitEditing={() => {
              void submit();
            }}
            placeholder="tu@correo.com"
            returnKeyType="done"
            textContentType="emailAddress"
            value={value}
          />
        )}
      />

      <InlineAlert message={serverError} />

      <Button
        fullWidth
        icon={<Send color={colors.onPrimary} size={18} />}
        label="Enviar instrucciones"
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
  successMessage: {
    lineHeight: 22,
  },
  tipCard: {
    padding: 14,
    width: '100%',
  },
  tipText: {
    lineHeight: 18,
    textAlign: 'center',
  },
  actions: {
    gap: spacing.md,
    marginTop: 6,
    width: '100%',
  },
});
