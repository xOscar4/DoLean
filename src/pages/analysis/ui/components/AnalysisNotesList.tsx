import { StyleSheet, View } from 'react-native';

import {
  getDeviationTone,
  toSolfeo,
  type NoteSegment,
} from '@/entities/audio';
import { formatCents } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Badge, type BadgeTone } from '@/shared/ui';

interface AnalysisNotesListProps {
  notes: NoteSegment[];
  maxItems?: number;
}

function deviationBadgeTone(cents: number | null): BadgeTone {
  const tone = getDeviationTone(cents);
  return tone === 'warning' ? 'primary' : tone;
}

function confidenceLabel(confidence: number | null): string {
  if (confidence === null || !Number.isFinite(confidence)) {
    return 'Confianza no disponible';
  }

  return `Confianza ${Math.round(Math.max(0, Math.min(1, confidence)) * 100)}%`;
}

export function AnalysisNotesList({ notes, maxItems = 80 }: AnalysisNotesListProps) {
  const visibleNotes = notes.slice(0, maxItems);

  return (
    <View style={styles.list}>
      {visibleNotes.map((note, index) => (
        <View
          key={note.id}
          style={[styles.row, index < visibleNotes.length - 1 ? styles.rowDivider : null]}
        >
          <View style={styles.noteChip}>
            <AppText variant="mono">{toSolfeo(note.noteName) ?? '—'}</AppText>
          </View>

          <View style={styles.noteInfo}>
            <AppText variant="bodyStrong">
              {note.startTime.toFixed(2)} s – {note.endTime.toFixed(2)} s
            </AppText>
            <AppText color={colors.textMuted} variant="caption">
              {note.frequencyHz !== null && Number.isFinite(note.frequencyHz)
                ? `${note.frequencyHz.toFixed(1)} Hz`
                : 'Frecuencia no disponible'}{' '}
              · {confidenceLabel(note.confidence)}
            </AppText>
          </View>

          <Badge label={formatCents(note.deviationCents)} tone={deviationBadgeTone(note.deviationCents)} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 0,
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
  noteChip: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.sm,
    justifyContent: 'center',
    minWidth: 50,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  noteInfo: {
    flex: 1,
    gap: 1,
  },
});
