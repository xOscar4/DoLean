import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { View, StyleSheet } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import { Button, InlineAlert, Input } from '@/shared/ui';

import { projectFormSchema, type ProjectFormValues } from '../model/project-form';

interface ProjectFormProps {
  defaultValues?: Partial<ProjectFormValues>;
  submitLabel: string;
  isSubmitting?: boolean;
  serverError?: string | null;
  onSubmit: (values: ProjectFormValues) => void | Promise<void>;
}

export function ProjectForm({
  defaultValues,
  submitLabel,
  isSubmitting = false,
  serverError,
  onSubmit,
}: ProjectFormProps) {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isFormSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: defaultValues?.name ?? '',
      description: defaultValues?.description ?? '',
    },
  });

  const loading = isSubmitting || isFormSubmitting;
  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="name"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="sentences"
            autoCorrect={false}
            error={error?.message}
            label="Nombre del proyecto"
            maxLength={160}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Ej. Entrevista de investigación"
            returnKeyType="next"
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <Input
            autoCapitalize="sentences"
            error={error?.message}
            hint="Opcional. Resume el objetivo de este proyecto."
            label="Descripción"
            maxLength={2_000}
            multiline
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="¿Qué quieres lograr con este proyecto?"
            value={value ?? ''}
          />
        )}
      />

      <InlineAlert message={serverError} />

      <Button
        fullWidth
        icon={loading ? undefined : <Check color={colors.onPrimary} size={18} />}
        label={submitLabel}
        loading={loading}
        onPress={() => {
          void submit();
        }}
        size="lg"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg,
  },
});
