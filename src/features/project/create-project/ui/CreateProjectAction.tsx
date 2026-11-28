import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Alert } from 'react-native';

import { ProjectForm, type Project, type ProjectFormValues } from '@/entities/project';
import { getErrorMessage } from '@/shared/api';
import { colors } from '@/shared/theme';
import { Button, SheetModal, type ButtonSize, type ButtonVariant } from '@/shared/ui';

import { useCreateProject } from '../model';

interface CreateProjectActionProps {
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  onCreated?: (project: Project) => void;
}

export function CreateProjectAction({
  label = 'Nuevo proyecto',
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  onCreated,
}: CreateProjectActionProps) {
  const [visible, setVisible] = useState(false);
  const mutation = useCreateProject();

  const close = () => {
    setVisible(false);
    mutation.reset();
  };

  const handleSubmit = (values: ProjectFormValues) => {
    mutation.mutate(values, {
      onSuccess: (created) => {
        setVisible(false);
        mutation.reset();

        // Si la pantalla navega al proyecto creado, esa navegación ya confirma el éxito.
        if (onCreated) {
          onCreated(created);
          return;
        }

        Alert.alert(
          '¡Proyecto creado!',
          `El proyecto "${created.name}" fue creado con éxito y añadido a tu lista.`,
          [{ text: 'Aceptar' }],
        );
      },
    });
  };

  return (
    <>
      <Button
        fullWidth={fullWidth}
        icon={<Plus color={variant === 'primary' ? colors.onPrimary : colors.white} size={18} />}
        label={label}
        onPress={() => setVisible(true)}
        size={size}
        variant={variant}
      />

      <SheetModal
        onClose={close}
        subtitle="Dale un nombre claro para encontrarlo fácilmente."
        title="Nuevo proyecto"
        visible={visible}
      >
        {visible ? (
          <ProjectForm
            isSubmitting={mutation.isPending}
            onSubmit={handleSubmit}
            serverError={mutation.error ? getErrorMessage(mutation.error) : null}
            submitLabel="Crear proyecto"
          />
        ) : null}
      </SheetModal>
    </>
  );
}
