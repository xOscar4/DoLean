import { AudioLines, Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatBytes, formatDateTime, formatRelativeDate } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Badge } from '@/shared/ui';

import type { CorrectionVersion } from '../model/types';

interface VersionListProps {
  /** Ordenadas de más reciente a más antigua (orden del backend). */
  versions: CorrectionVersion[];
  selectedId: string | null;
  onSelect: (version: CorrectionVersion) => void;
}

/** Lista presentacional de versiones corregidas: no descarga ni reproduce nada. */
export function VersionList({ versions, selectedId, onSelect }: VersionListProps) {
  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {versions.map((version, index) => {
        const selected = version.id === selectedId;
        const isLatest = index === 0;

        return (
          <Pressable
            accessibilityHint="Selecciona esta versión para compararla con el original"
            accessibilityLabel={`Versión corregida ${formatDateTime(version.createdAt)}${
              isLatest ? ', la más reciente' : ''
            }`}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            key={version.id}
            onPress={() => onSelect(version)}
            style={({ pressed }) => [
              styles.row,
              selected && styles.rowSelected,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.icon, selected && styles.iconSelected]}>
              {selected ? (
                <Check color={colors.success} size={18} />
              ) : (
                <AudioLines color={colors.textMuted} size={18} />
              )}
            </View>

            <View style={styles.text}>
              <AppText numberOfLines={1} variant="bodyStrong">
                {formatRelativeDate(version.createdAt)}
              </AppText>
              <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
                {formatDateTime(version.createdAt)} · {formatBytes(version.sizeBytes)}
              </AppText>
            </View>

            {isLatest ? <Badge label="Más reciente" tone="success" /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowSelected: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
  },
  pressed: {
    opacity: 0.75,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  iconSelected: {
    backgroundColor: colors.successSoft,
  },
  text: {
    flex: 1,
    gap: spacing.xxs,
  },
});
