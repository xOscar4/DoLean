import { MonitorSmartphone } from 'lucide-react-native';
import { useState } from 'react';

import { useAuth } from '@/entities/user';
import { getErrorMessage } from '@/shared/api';
import { colors } from '@/shared/theme';
import { Button, ConfirmDialog, InlineAlert } from '@/shared/ui';

/**
 * `POST /auth/logout-all`: útil si perdiste un teléfono o iniciaste sesión en un equipo ajeno.
 * Revoca todos los refresh tokens del usuario; este dispositivo también vuelve al login.
 */
export function LogoutAllButton() {
  const { signOutEverywhere } = useAuth();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setLoading(true);
    setError(null);

    try {
      await signOutEverywhere();
    } catch (cause) {
      setError(getErrorMessage(cause));
      setConfirmVisible(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        fullWidth
        icon={<MonitorSmartphone color={colors.danger} size={17} />}
        label="Cerrar sesión en todos los dispositivos"
        onPress={() => setConfirmVisible(true)}
        variant="danger"
      />
      <InlineAlert message={error} />

      <ConfirmDialog
        confirmLabel="Cerrar todas"
        destructive
        loading={loading}
        message="Se cerrarán todas tus sesiones abiertas, incluida esta. Tendrás que volver a iniciar sesión en cada dispositivo."
        onCancel={() => setConfirmVisible(false)}
        onConfirm={() => {
          void handleConfirm();
        }}
        title="¿Cerrar todas las sesiones?"
        visible={confirmVisible}
      />
    </>
  );
}
