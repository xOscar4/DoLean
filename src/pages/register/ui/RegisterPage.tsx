import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { RegisterForm } from '@/features/auth/register';
import { colors, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';
import { AuthShell } from '@/widgets/auth-shell';

export function RegisterPage() {
  return (
    <AuthShell
      footer={
        <View style={styles.footer}>
          <AppText color={colors.textMuted} variant="caption">
            ¿Ya tienes una cuenta?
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
      subtitle="Crea tu espacio personal para organizar ideas de audio."
      title="Crea tu cuenta"
    >
      <RegisterForm />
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
