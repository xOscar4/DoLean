import { LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useAuth } from '@/entities/user';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, ConfirmDialog } from '@/shared/ui';

interface LogoutButtonProps {
  showLabel?: boolean;
}

export function LogoutButton({ showLabel = false }: LogoutButtonProps) {
  const { signOut } = useAuth();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);

    try {
      await signOut();
    } finally {
      setLoading(false);
      setConfirmVisible(false);
    }
  };

  return (
    <>
      <Pressable
        accessibilityLabel="Cerrar sesión"
        accessibilityRole="button"
        onPress={() => setConfirmVisible(true)}
        style={({ pressed }) => [
          styles.button,
          showLabel && styles.buttonWithLabel,
          pressed && styles.pressed,
        ]}
      >
        <LogOut color={colors.textSecondary} size={19} />
        {showLabel ? <AppText variant="bodyStrong">Cerrar sesión</AppText> : null}
      </Pressable>

      <ConfirmDialog
        confirmLabel="Cerrar sesión"
        destructive
        loading={loading}
        message="Se cerrará tu sesión en este dispositivo. Podrás volver a entrar con tu correo y contraseña."
        onCancel={() => setConfirmVisible(false)}
        onConfirm={() => {
          void handleSignOut();
        }}
        title="¿Cerrar sesión?"
        visible={confirmVisible}
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  buttonWithLabel: {
    paddingHorizontal: 16,
    width: undefined,
  },
  pressed: {
    opacity: 0.8,
  },
});
