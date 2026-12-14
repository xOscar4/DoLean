import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert } from 'react-native';

import type { Project } from '@/entities/project';
import { getErrorMessage } from '@/shared/api';
import { colors } from '@/shared/theme';
import { Button, ConfirmDialog } from '@/shared/ui';

import { useDeleteProject } from '../model';

interface DeleteProjectActionProps {
  project: Project;
  onDeleted?: () => void;
  /** Solo el icono (p. ej. en la cabecera del proyecto). */
  iconOnly?: boolean;
}

export function DeleteProjectAction({
  project,
  onDeleted,
  iconOnly = false,
}: DeleteProjectActionProps) {
  const [visible, setVisible] = useState(false);
  const mutation = useDeleteProject();

  const open = () => {
    mutation.reset();
    setVisible(true);
  };

  const close = () => {
    if (!mutation.isPending) {
      setVisible(false);
      mutation.reset();
    }
  };

  const handleDelete = () => {
    mutation.mutate(project.id, {
      onSuccess: () => {
        setVisible(false);
        onDeleted?.();
        Alert.alert(
          '¡Proyecto eliminado!',
          `El proyecto "${project.name}" fue eliminado correctamente.`,
          [{ text: 'Aceptar' }],
        );
      },
    });
  };

  return (
    <>
      {iconOnly ? (
        <Button
          accessibilityLabel="Eliminar proyecto"
          icon={<Trash2 color={colors.danger} size={16} />}
          onPress={open}
          size="sm"
          variant="glass"
        />
      ) : (
        <Button
          fullWidth
          icon={<Trash2 color={colors.danger} size={18} />}
          label="Eliminar proyecto"
          onPress={open}
          variant="danger"
        />
      )}

      <ConfirmDialog
        confirmLabel="Eliminar"
        destructive
        error={mutation.error ? getErrorMessage(mutation.error) : null}
        loading={mutation.isPending}
        message={`Se eliminará "${project.name}" de forma permanente. Esta acción no se puede deshacer.`}
        onCancel={close}
        onConfirm={handleDelete}
        title="¿Eliminar este proyecto?"
        visible={visible}
      />
    </>
  );
}
