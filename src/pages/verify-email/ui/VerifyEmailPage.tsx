import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { VerifyEmailForm } from '@/features/auth/verify-email';
import { colors, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';
import { AuthShell } from '@/widgets/auth-shell';

export function VerifyEmailPage() {
  return (
    <AuthShell
      footer={
        <View style={styles.footer}>
          <AppText color={colors.textMuted} variant="caption">
            ¿Ya verificaste tu correo?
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
      subtitle="Escribe el código de 6 dígitos que enviamos a tu correo para activar tu cuenta."
      title="Verifica tu correo"
    >
      <VerifyEmailForm />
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
