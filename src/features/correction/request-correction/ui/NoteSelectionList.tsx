import { ArrowRight, Check, Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { getDeviationTone, midiToNoteName, type NoteSegment } from '@/entities/audio';
import { formatCents } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Badge, Button, type BadgeTone } from '@/shared/ui';

import {
  adjustSelection,
  buildDefaultSelection,
  countSelected,
  MAX_CORRECTION_EDITS,
  MAX_TARGET_MIDI,
  MIN_TARGET_MIDI,
  toggleNote,
  type CorrectionSelection,
} from '../model/build-edits';

interface NoteSelectionListProps {
  /** Notas corregibles (con tono detectado), ya ordenadas. */
  notes: NoteSegment[];
  selection: CorrectionSelection;
  onSelectionChange: (selection: CorrectionSelection) => void;
  disabled?: boolean;
}

function deviationBadgeTone(cents: number | null): BadgeTone {
  const tone = getDeviationTone(cents);
  return tone === 'warning' ? 'primary' : tone;
}

export function NoteSelectionList({
  notes,
  selection,
  onSelectionChange,
  disabled = false,
}: NoteSelectionListProps) {
  const selectedCount = countSelected(selection);
  const atLimit = selectedCount >= MAX_CORRECTION_EDITS;

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <AppText
          accessibilityLabel={`${selectedCount} de ${MAX_CORRECTION_EDITS} notas seleccionadas`}
          color={atLimit ? colors.warning : colors.textSecondary}
          variant="bodyStrong"
        >
          {selectedCount} de {MAX_CORRECTION_EDITS}
        </AppText>
        <View style={styles.toolbarActions}>
          <Button
            disabled={disabled}
            label="Seleccionar desafinadas"
            onPress={() => onSelectionChange(buildDefaultSelection(notes))}
            size="sm"
            variant="secondary"
          />
          <Button
            disabled={disabled || selectedCount === 0}
            label="Quitar selección"
            onPress={() => onSelectionChange({})}
            size="sm"
            variant="ghost"
          />
        </View>
      </View>

      <View>
        {notes.map((note, index) => {
          const target = selection[note.id];
          const isSelected = target !== undefined;
          const detectedName = midiToNoteName(note.detectedMidi ?? 0);
          const targetName = isSelected ? midiToNoteName(target) : '—';
          const rowDisabled = disabled || (!isSelected && atLimit);

          return (
            <View
              key={note.id}
              style={[styles.row, index < notes.length - 1 ? styles.rowDivider : null]}
            >
              <Pressable
                accessibilityHint={
                  !isSelected && atLimit
                    ? `Límite de ${MAX_CORRECTION_EDITS} notas alcanzado`
                    : undefined
                }
                accessibilityLabel={`Nota ${detectedName} de ${note.startTime.toFixed(2)} a ${note.endTime.toFixed(2)} segundos`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected, disabled: rowDisabled }}
                disabled={rowDisabled}
                hitSlop={6}
                onPress={() => onSelectionChange(toggleNote(selection, note))}
                style={[styles.rowMain, rowDisabled && !isSelected ? styles.dimmed : null]}
              >
                <View style={[styles.checkbox, isSelected ? styles.checkboxChecked : null]}>
                  {isSelected ? <Check color={colors.onPrimary} size={13} /> : null}
                </View>

                <View style={styles.noteInfo}>
                  <View style={styles.pitchRow}>
                    <AppText variant="mono">{detectedName}</AppText>
                    <ArrowRight color={colors.textMuted} size={14} />
                    <AppText color={isSelected ? colors.primary : colors.textMuted} variant="mono">
                      {targetName}
                    </AppText>
                  </View>
                  <AppText color={colors.textMuted} variant="caption">
                    {note.startTime.toFixed(2)} s – {note.endTime.toFixed(2)} s
                  </AppText>
                </View>

                <Badge
                  label={formatCents(note.deviationCents)}
                  tone={deviationBadgeTone(note.deviationCents)}
                />
              </Pressable>

              <View style={styles.stepper}>
                <Button
                  accessibilityLabel={`Bajar un semitono el objetivo de ${detectedName}`}
                  disabled={disabled || !isSelected || target <= MIN_TARGET_MIDI}
                  icon={<Minus color={colors.text} size={16} />}
                  onPress={() => onSelectionChange(adjustSelection(selection, note.id, -1))}
                  size="sm"
                  variant="secondary"
                />
                <Button
                  accessibilityLabel={`Subir un semitono el objetivo de ${detectedName}`}
                  disabled={disabled || !isSelected || target >= MAX_TARGET_MIDI}
                  icon={<Plus color={colors.text} size={16} />}
                  onPress={() => onSelectionChange(adjustSelection(selection, note.id, 1))}
                  size="sm"
                  variant="secondary"
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  toolbar: {
    gap: spacing.md,
  },
  toolbarActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: 10,
  },
  rowDivider: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  rowMain: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: spacing.md,
  },
  dimmed: {
    opacity: 0.5,
  },
  checkbox: {
    alignItems: 'center',
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  noteInfo: {
    flex: 1,
    gap: spacing.xxs,
  },
  pitchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
