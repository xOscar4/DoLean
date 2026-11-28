import { IN_TUNE_CENTS, midiToNoteName, type NoteSegment } from '@/entities/audio';
import type { CorrectionEdit } from '@/entities/correction';

/** Límites del contrato `POST /audio-files/{id}/corrections`. */
export const MIN_CORRECTION_EDITS = 1;
export const MAX_CORRECTION_EDITS = 64;
export const MIN_TARGET_MIDI = 0;
export const MAX_TARGET_MIDI = 127;

/** noteId → MIDI objetivo. Una nota está seleccionada si tiene entrada. */
export type CorrectionSelection = Readonly<Record<string, number>>;

export type BuildEditsResult =
  | { ok: true; edits: CorrectionEdit[] }
  | { ok: false; reason: string };

function hasPitch(note: NoteSegment): note is NoteSegment & { detectedMidi: number } {
  return note.detectedMidi !== null && Number.isFinite(note.detectedMidi);
}

function formatSeconds(value: number): string {
  return `${value.toFixed(2)} s`;
}

export function clampMidi(value: number): number {
  return Math.min(MAX_TARGET_MIDI, Math.max(MIN_TARGET_MIDI, Math.round(value)));
}

/** Solo las notas con tono detectado pueden corregirse (el backend responde 422 si no). */
export function getCorrectableNotes(notes: readonly NoteSegment[]): NoteSegment[] {
  return notes.filter(hasPitch).sort((left, right) => left.startTime - right.startTime);
}

export function isOutOfTune(note: NoteSegment): boolean {
  return (
    note.deviationCents !== null &&
    Number.isFinite(note.deviationCents) &&
    Math.abs(note.deviationCents) > IN_TUNE_CENTS
  );
}

/** Objetivo por defecto: el semitono temperado más cercano a la nota detectada. */
export function getDefaultTarget(note: NoteSegment): number {
  return clampMidi(note.detectedMidi ?? 0);
}

export function adjustTarget(current: number, delta: number): number {
  return clampMidi(current + delta);
}

/**
 * Selección por defecto: notas corregibles desafinadas (|desviación| > IN_TUNE_CENTS),
 * en orden temporal y como máximo MAX_CORRECTION_EDITS.
 */
export function buildDefaultSelection(notes: readonly NoteSegment[]): CorrectionSelection {
  const selection: Record<string, number> = {};

  getCorrectableNotes(notes)
    .filter(isOutOfTune)
    .slice(0, MAX_CORRECTION_EDITS)
    .forEach((note) => {
      selection[note.id] = getDefaultTarget(note);
    });

  return selection;
}

/** Reconstruye una selección a partir de edits previos, ignorando notas que ya no existen. */
export function selectionFromEdits(
  notes: readonly NoteSegment[],
  edits: readonly CorrectionEdit[],
): CorrectionSelection {
  const correctableIds = new Set(getCorrectableNotes(notes).map((note) => note.id));
  const selection: Record<string, number> = {};

  edits.slice(0, MAX_CORRECTION_EDITS).forEach((edit) => {
    if (correctableIds.has(edit.noteId)) {
      selection[edit.noteId] = clampMidi(edit.targetMidi);
    }
  });

  return selection;
}

export function countSelected(selection: CorrectionSelection): number {
  return Object.keys(selection).length;
}

/** Marca o desmarca una nota. No permite superar MAX_CORRECTION_EDITS. */
export function toggleNote(selection: CorrectionSelection, note: NoteSegment): CorrectionSelection {
  if (note.id in selection) {
    const next = { ...selection };
    delete next[note.id];
    return next;
  }

  if (!hasPitch(note) || countSelected(selection) >= MAX_CORRECTION_EDITS) {
    return selection;
  }

  return { ...selection, [note.id]: getDefaultTarget(note) };
}

export function adjustSelection(
  selection: CorrectionSelection,
  noteId: string,
  delta: number,
): CorrectionSelection {
  const current = selection[noteId];

  if (current === undefined) {
    return selection;
  }

  return { ...selection, [noteId]: adjustTarget(current, delta) };
}

/**
 * Convierte la selección en `edits` validando el contrato antes de enviar:
 * 1–64 notas, MIDI entero 0–127, notas con tono y sin intervalos [inicio, fin) superpuestos.
 */
export function buildEdits(
  notes: readonly NoteSegment[],
  selection: CorrectionSelection,
): BuildEditsResult {
  const selected = getCorrectableNotes(notes).filter((note) => note.id in selection);
  const unknownCount = countSelected(selection) - selected.length;

  if (unknownCount > 0) {
    return {
      ok: false,
      reason:
        'Hay notas seleccionadas sin tono detectado o que ya no pertenecen al análisis. Quita la selección y vuelve a elegirlas.',
    };
  }

  if (selected.length < MIN_CORRECTION_EDITS) {
    return { ok: false, reason: 'Selecciona al menos una nota para corregir.' };
  }

  if (selected.length > MAX_CORRECTION_EDITS) {
    return {
      ok: false,
      reason: `Puedes corregir como máximo ${MAX_CORRECTION_EDITS} notas por solicitud; tienes ${selected.length} seleccionadas.`,
    };
  }

  for (const note of selected) {
    const target = selection[note.id];

    if (!Number.isInteger(target) || target < MIN_TARGET_MIDI || target > MAX_TARGET_MIDI) {
      return {
        ok: false,
        reason: `La nota objetivo de ${formatSeconds(note.startTime)} debe ser un valor MIDI entero entre ${MIN_TARGET_MIDI} y ${MAX_TARGET_MIDI}.`,
      };
    }
  }

  for (let index = 1; index < selected.length; index += 1) {
    const previous = selected[index - 1];
    const current = selected[index];

    if (current.startTime < previous.endTime) {
      return {
        ok: false,
        reason: `Las notas ${midiToNoteName(previous.detectedMidi ?? 0)} (${formatSeconds(previous.startTime)}) y ${midiToNoteName(current.detectedMidi ?? 0)} (${formatSeconds(current.startTime)}) se superponen en el tiempo. Deja solo una de ellas seleccionada.`,
      };
    }
  }

  return {
    ok: true,
    edits: selected.map((note) => ({ noteId: note.id, targetMidi: selection[note.id] })),
  };
}
