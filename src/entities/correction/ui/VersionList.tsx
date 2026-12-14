import { Check } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { formatBytes, formatDateTime, formatRelativeDate } from '@/shared/lib';
import { colors, layout, radii, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import type { CorrectionVersion } from '../model/types';

interface VersionListProps {
  /** Ordenadas de más reciente a más antigua (orden del backend). */
  versions: CorrectionVersion[];
  selectedId: string | null;
  onSelect: (version: CorrectionVersion) => void;
}

/**
 * Selector presentacional de versiones corregidas en fichas horizontales: no descarga
 * ni reproduce nada. La versión 1 es la más antigua.
 */
export function VersionList({ versions, selectedId, onSelect }: VersionListProps) {
  return (
    <ScrollView
      accessibilityRole="radiogroup"
      contentContainerStyle={styles.content}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
    >
      {versions.map((version, index) => {
        const selected = version.id === selectedId;
        const isLatest = index === 0;
        const number = versions.length - index;

        return (
          <Pressable
            accessibilityHint="Selecciona esta versión para compararla con el original"
            accessibilityLabel={`Versión ${number}, ${formatDateTime(version.createdAt)}${
              isLatest ? ', la más reciente' : ''
            }`}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            key={version.id}
            onPress={() => onSelect(version)}
            style={({ pressed }) => [
              styles.chip,
              selected && styles.chipSelected,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.chipTop}>
              <AppText color={selected ? colors.success : colors.text} variant="subtitle">
                V{number}
              </AppText>
              {selected ? <Check color={colors.success} size={16} /> : null}
            </View>
            <AppText color={colors.textSecondary} numberOfLines={1} variant="caption">
              {formatRelativeDate(version.createdAt)}
            </AppText>
            <AppText color={colors.textFaint} numberOfLines={1} variant="caption">
              {isLatest ? 'Más reciente' : formatBytes(version.sizeBytes)}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Llega hasta el borde de la pantalla compensando el padding lateral de la página.
  scroll: {
    marginHorizontal: -layout.screenPadding,
  },
  content: {
    gap: spacing.sm,
    paddingHorizontal: layout.screenPadding,
  },
  chip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: spacing.xxs,
    minWidth: 112,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  chipSelected: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
  },
  chipTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pressed: {
    opacity: 0.75,
  },
});
