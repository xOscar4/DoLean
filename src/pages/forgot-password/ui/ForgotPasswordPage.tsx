import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ForgotPasswordForm } from '@/features/auth/forgot-password';
import { colors, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';
import { AuthShell } from '@/widgets/auth-shell';

export function ForgotPasswordPage() {
  return (
    <AuthShell
      footer={
        <View style={styles.footer}>
          <AppText color={colors.textMuted} variant="caption">
            ¿Recordaste tu contraseña?
          </AppText>
          <Link asChild href="/login">
            <Pressable accessibilityRole="link" hitSlop={8}>
              <AppText color={colors.primary} variant="bodyStrong">
                Iniciar sesión
              </AppText>
            </Pressable>
          </Link>
        </View>
      }
      subtitle="Te enviaremos las instrucciones para restablecer el acceso a tu cuenta."
      title="Recupera tu acceso"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
});
