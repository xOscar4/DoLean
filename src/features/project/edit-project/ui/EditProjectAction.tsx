import { Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { Alert } from 'react-native';

import {
  ProjectForm,
  type Project,
  type ProjectFormValues,
} from '@/entities/project';
import { getErrorMessage } from '@/shared/api';
import { colors } from '@/shared/theme';
import { Button, SheetModal } from '@/shared/ui';

import { useUpdateProject } from '../model';

interface EditProjectActionProps {
  project: Project;
  onUpdated?: (updated: Project) => void;
  /** Solo el icono (p. ej. en la cabecera del proyecto). */
  iconOnly?: boolean;
}

export function EditProjectAction({ project, onUpdated, iconOnly = false }: EditProjectActionProps) {
  const [visible, setVisible] = useState(false);
  const mutation = useUpdateProject();

  const close = () => {
    setVisible(false);
    mutation.reset();
  };

  const handleSubmit = (values: ProjectFormValues) => {
    mutation.mutate(
      { projectId: project.id, values },
      {
        onSuccess: (updated) => {
          setVisible(false);
          mutation.reset();
          onUpdated?.(updated);
          Alert.alert(
            '¡Proyecto actualizado!',
            `Los datos del proyecto "${updated.name}" se guardaron correctamente.`,
            [{ text: 'Aceptar' }],
          );
        },
      },
    );
  };

  return (
    <>
      {iconOnly ? (
        <Button
          accessibilityLabel="Editar proyecto"
          icon={<Pencil color={colors.text} size={16} />}
          onPress={() => setVisible(true)}
          size="sm"
          variant="glass"
        />
      ) : (
        <Button
          fullWidth
          icon={<Pencil color={colors.text} size={18} />}
          label="Editar proyecto"
          onPress={() => setVisible(true)}
          variant="secondary"
        />
      )}

      <SheetModal
        onClose={close}
        subtitle="Actualiza el nombre o la descripción del proyecto."
        title="Editar proyecto"
        visible={visible}
      >
        {visible ? (
          <ProjectForm
            defaultValues={{
              name: project.name,
              description: project.description ?? '',
            }}
            isSubmitting={mutation.isPending}
            onSubmit={handleSubmit}
            serverError={mutation.error ? getErrorMessage(mutation.error) : null}
            submitLabel="Guardar cambios"
          />
        ) : null}
      </SheetModal>
    </>
  );
}
