import type { NoteSegment } from './types';

export const IN_TUNE_CENTS = 15;

const NOTE_NAMES_SCIENTIFIC = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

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

const MAJOR_PROFILE = [
  6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88,
];

const MINOR_PROFILE = [
  6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17,
];

const LETTER_TO_PITCH_CLASS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export interface TonalityEstimate {
  label: string;
  root: number;
  mode: 'mayor' | 'menor';
  confidence: number;
}

export interface TuningSummary {
  noteCount: number;
  inTuneCount: number;
  inTuneRatio: number | null;
  averageAbsCents: number | null;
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

/**
 * Convierte un valor MIDI a nombre científico (por ejemplo 69 → "A4").
 * Se usa para etiquetar el piano-roll sin depender de datos externos.
 */
export function midiToNoteName(midi: number): string {
  const rounded = Math.round(midi);
  const pitchClass = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  return `${NOTE_NAMES_SCIENTIFIC[pitchClass]}${octave}`;
}

function getPitchClass(note: NoteSegment): number | null {
  if (note.detectedMidi !== null && Number.isFinite(note.detectedMidi)) {
    return ((Math.round(note.detectedMidi) % 12) + 12) % 12;
  }

  if (!note.noteName) {
    return null;
  }

  const match = /^([A-Ga-g])([#b]?)/.exec(note.noteName.trim());

  if (!match) {
    return null;
  }

  const base = LETTER_TO_PITCH_CLASS[match[1].toUpperCase()];

  if (base === undefined) {
    return null;
  }

  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return ((base + accidental) % 12 + 12) % 12;
}

function getWeight(note: NoteSegment): number {
  const duration = Math.max(0.05, note.endTime - note.startTime);
  const confidence =
    note.confidence === null || !Number.isFinite(note.confidence)
      ? 1
      : Math.min(1, Math.max(0, note.confidence));

  return duration * confidence;
}

function pearsonCorrelation(values: number[], profile: number[]): number {
  const count = values.length;
  const meanValues = values.reduce((sum, value) => sum + value, 0) / count;
  const meanProfile = profile.reduce((sum, value) => sum + value, 0) / count;

  let numerator = 0;
  let valuesVariance = 0;
  let profileVariance = 0;

  for (let index = 0; index < count; index += 1) {
    const valueDelta = values[index] - meanValues;
    const profileDelta = profile[index] - meanProfile;
    numerator += valueDelta * profileDelta;
    valuesVariance += valueDelta * valueDelta;
    profileVariance += profileDelta * profileDelta;
  }

  const denominator = Math.sqrt(valuesVariance * profileVariance);
  return denominator === 0 ? 0 : numerator / denominator;
}

/**
 * Estimación local de tonalidad (perfil de Krumhansl-Kessler).
 *
 * El backend todavía no expone un campo de tonalidad; este cálculo se realiza
 * en el dispositivo a partir de las notas detectadas y se muestra claramente
 * como una estimación, nunca como un dato oficial del servidor.
 */
export function estimateTonality(notes: NoteSegment[]): TonalityEstimate | null {
  const histogram = Array.from({ length: 12 }, () => 0);

  notes.forEach((note) => {
    const pitchClass = getPitchClass(note);

    if (pitchClass === null) {
      return;
    }

    histogram[pitchClass] += getWeight(note);
  });

  const total = histogram.reduce((sum, value) => sum + value, 0);

  if (total <= 0) {
    return null;
  }

  let best: { root: number; mode: 'mayor' | 'menor'; score: number } | null = null;

  for (let root = 0; root < 12; root += 1) {
    const rotated = histogram.map((_, index) => histogram[(index + root) % 12]);
    const majorScore = pearsonCorrelation(rotated, MAJOR_PROFILE);
    const minorScore = pearsonCorrelation(rotated, MINOR_PROFILE);

    if (!best || majorScore > best.score) {
      best = { root, mode: 'mayor', score: majorScore };
    }

    if (!best || minorScore > best.score) {
      best = { root, mode: 'menor', score: minorScore };
    }
  }

  if (!best) {
    return null;
  }

  return {
    label: `${NOTE_NAMES_ES[best.root]} ${best.mode}`,
    root: best.root,
    mode: best.mode,
    confidence: Math.max(0, Math.min(1, (best.score + 1) / 2)),
  };
}

export function summarizeTuning(notes: NoteSegment[]): TuningSummary {
  const deviations = notes
    .map((note) => note.deviationCents)
    .filter((value): value is number => value !== null && Number.isFinite(value));

  const inTuneCount = deviations.filter((value) => Math.abs(value) <= IN_TUNE_CENTS).length;
  const averageAbsCents =
    deviations.length > 0
      ? deviations.reduce((sum, value) => sum + Math.abs(value), 0) / deviations.length
      : null;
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
    inTuneCount,
    inTuneRatio: deviations.length > 0 ? inTuneCount / deviations.length : null,
    averageAbsCents,
    averageCents,
    durationSeconds: notes.reduce((max, note) => Math.max(max, note.endTime), 0),
    lowestNote: sortedByPitch[0]?.noteName ?? null,
    highestNote: sortedByPitch[sortedByPitch.length - 1]?.noteName ?? null,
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
      noteName: note.noteName,
    }));
  }

  const step = (candidates.length - 1) / (maxPoints - 1);
  const sampled: PitchPoint[] = [];

  for (let index = 0; index < maxPoints; index += 1) {
    const note = candidates[Math.round(index * step)];
    sampled.push({
      time: (note.startTime + note.endTime) / 2,
      cents: Math.max(-50, Math.min(50, note.deviationCents ?? 0)),
      noteName: note.noteName,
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
