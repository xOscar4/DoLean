import type { NoteSegment } from './types';

/**
 * Umbral de "afinado" en cents. Coincide con el que usa el backend para `in_tune_ratio`
 * (fracción del tiempo con |desviación| <= 20 cents), así la UI y el servidor dicen lo mismo.
 */
export const IN_TUNE_CENTS = 20;

const NOTE_NAMES_ES = [
  'Do',
  'Do#',
  'Re',
  'Re#',
  'Mi',
  'Fa',
  'Fa#',
  'Sol',
  'Sol#',
  'La',
  'La#',
  'Si',
] as const;

/**
 * Datos descriptivos que el servidor no envía (rango y sesgo). La puntuación, el tiempo
 * afinado y la desviación media absoluta vienen calculados por el backend en `Analysis`.
 */
export interface TuningSummary {
  noteCount: number;
  /** Media con signo: positiva = tendencia a cantar alto, negativa = bajo. */
  averageCents: number | null;
  durationSeconds: number;
  lowestNote: string | null;
  highestNote: string | null;
}

export interface PitchPoint {
  time: number;
  cents: number;
  noteName: string | null;
}

const SCIENTIFIC_TO_SOLFEO: Record<string, string> = {
  C: 'Do',
  'C#': 'Do#',
  Db: 'Do#',
  D: 'Re',
  'D#': 'Re#',
  Eb: 'Re#',
  E: 'Mi',
  F: 'Fa',
  'F#': 'Fa#',
  Gb: 'Fa#',
  G: 'Sol',
  'G#': 'Sol#',
  Ab: 'Sol#',
  A: 'La',
  'A#': 'La#',
  Bb: 'La#',
  B: 'Si',
};

/**
 * Convierte un valor MIDI a nombre en solfeo con octava (por ejemplo 69 → "La4").
 * Se usa para etiquetar el piano-roll y las notas objetivo.
 */
export function midiToNoteName(midi: number): string {
  const rounded = Math.round(midi);
  const pitchClass = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  return `${NOTE_NAMES_ES[pitchClass]}${octave}`;
}

/**
 * El backend usa notación inglesa ("F#4", "C"). Para el usuario se muestra en solfeo
 * ("Fa#4", "Do"). Si el texto no empieza por una nota reconocible, se devuelve igual.
 */
export function toSolfeo(name: string | null | undefined): string | null {
  if (!name) {
    return null;
  }

  return name.trim().replace(/^([A-G])([#b]?)/, (match, letter: string, accidental: string) => {
    return SCIENTIFIC_TO_SOLFEO[`${letter}${accidental}`] ?? SCIENTIFIC_TO_SOLFEO[letter] ?? match;
  });
}

export function summarizeTuning(notes: NoteSegment[]): TuningSummary {
  const deviations = notes
    .map((note) => note.deviationCents)
    .filter((value): value is number => value !== null && Number.isFinite(value));

  const averageCents =
    deviations.length > 0
      ? deviations.reduce((sum, value) => sum + value, 0) / deviations.length
      : null;

  const midiNotes = notes.filter(
    (note) => note.detectedMidi !== null && Number.isFinite(note.detectedMidi),
  );
  const sortedByPitch = [...midiNotes].sort(
    (left, right) => (left.detectedMidi ?? 0) - (right.detectedMidi ?? 0),
  );

  return {
    noteCount: notes.length,
    averageCents,
    durationSeconds: notes.reduce((max, note) => Math.max(max, note.endTime), 0),
    lowestNote: toSolfeo(sortedByPitch[0]?.noteName),
    highestNote: toSolfeo(sortedByPitch[sortedByPitch.length - 1]?.noteName),
  };
}

export function buildPitchPoints(notes: NoteSegment[], maxPoints = 180): PitchPoint[] {
  const candidates = notes
    .filter(
      (note) =>
        note.deviationCents !== null &&
        Number.isFinite(note.deviationCents) &&
        Number.isFinite(note.startTime),
    )
    .sort((left, right) => left.startTime - right.startTime);

  if (candidates.length <= maxPoints) {
    return candidates.map((note) => ({
      time: (note.startTime + note.endTime) / 2,
      cents: Math.max(-50, Math.min(50, note.deviationCents ?? 0)),
      noteName: toSolfeo(note.noteName),
    }));
  }

  const step = (candidates.length - 1) / (maxPoints - 1);
  const sampled: PitchPoint[] = [];

  for (let index = 0; index < maxPoints; index += 1) {
    const note = candidates[Math.round(index * step)];
    sampled.push({
      time: (note.startTime + note.endTime) / 2,
      cents: Math.max(-50, Math.min(50, note.deviationCents ?? 0)),
      noteName: toSolfeo(note.noteName),
    });
  }

  return sampled;
}

export function getDeviationTone(cents: number | null): 'success' | 'warning' | 'danger' | 'neutral' {
  if (cents === null || !Number.isFinite(cents)) {
    return 'neutral';
  }

  if (Math.abs(cents) <= IN_TUNE_CENTS) {
    return 'success';
  }

  return cents > 0 ? 'warning' : 'danger';
}
