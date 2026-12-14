import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { LoginForm } from '@/features/auth/login';
import { colors, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';
import { AuthShell } from '@/widgets/auth-shell';

export function LoginPage() {
  return (
    <AuthShell
      footer={
        <View style={styles.footer}>
          <AppText color={colors.textMuted} variant="caption">
            ¿Aún no tienes cuenta?
          </AppText>
          <Link asChild href="/register">
            <Pressable accessibilityRole="link" hitSlop={8}>
              <AppText color={colors.primary} variant="bodyStrong">
                Crear cuenta
              </AppText>
            </Pressable>
          </Link>
        </View>
      }
      subtitle="Inicia sesión para continuar con tus proyectos de audio."
      title="Bienvenido de nuevo"
    >
      <LoginForm />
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
