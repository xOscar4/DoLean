import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ResetPasswordForm } from '@/features/auth/reset-password';
import { colors, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';
import { AuthShell } from '@/widgets/auth-shell';

export function ResetPasswordPage() {
  return (
    <AuthShell
      footer={
        <View style={styles.footer}>
          <AppText color={colors.textMuted} variant="caption">
            ¿Deseas volver atrás?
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
      subtitle="Ingresa el código de 6 dígitos que recibiste por correo y define una contraseña segura de mínimo 8 caracteres."
      title="Nueva contraseña"
    >
      <ResetPasswordForm />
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
