import { Piano, Wand2, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type CorrectionFormMode = 'auto' | 'manual';

interface ModeOption {
  value: CorrectionFormMode;
  icon: LucideIcon;
  title: string;
  description: string;
}

const OPTIONS: readonly ModeOption[] = [
  {
    value: 'auto',
    icon: Wand2,
    title: 'Automática',
    description: 'Ajustamos todas las notas a la escala',
  },
  {
    value: 'manual',
    icon: Piano,
    title: 'Manual',
    description: 'Tú eliges cada nota en el piano roll',
  },
];

interface ModePickerProps {
  value: CorrectionFormMode;
  onChange: (mode: CorrectionFormMode) => void;
  disabled?: boolean;
}

/** Dos tarjetas grandes para elegir el modo de corrección. */
export function ModePicker({ value, onChange, disabled = false }: ModePickerProps) {
  return (
    <View accessibilityLabel="Modo de corrección" accessibilityRole="radiogroup" style={styles.row}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        const Icon = option.icon;

        return (
          <Pressable
            accessibilityHint={option.description}
            accessibilityLabel={option.title}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            key={option.value}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.card,
              selected && styles.cardSelected,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.icon, selected && styles.iconSelected]}>
              <Icon color={selected ? colors.onPrimary : colors.textSecondary} size={20} />
            </View>
            <AppText color={selected ? colors.text : colors.textSecondary} variant="bodyStrong">
              {option.title}
            </AppText>
            <AppText color={colors.textMuted} numberOfLines={2} variant="caption">
              {option.description}
            </AppText>
            <View style={[styles.radio, selected && styles.radioSelected]}>
              {selected ? <View style={styles.radioDot} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    flex: 1,
    gap: spacing.sm,
    padding: 14,
  },
  cardSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    marginBottom: 2,
    width: 40,
  },
  iconSelected: {
    backgroundColor: colors.primaryStrong,
  },
  radio: {
    alignItems: 'center',
    borderColor: colors.borderStrong,
    borderRadius: 9,
    borderWidth: 1.5,
    height: 18,
    justifyContent: 'center',
    position: 'absolute',
    right: 12,
    top: 12,
    width: 18,
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    backgroundColor: colors.primary,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
});
