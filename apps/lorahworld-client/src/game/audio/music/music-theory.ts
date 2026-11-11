// music-theory.ts
//
// The little theory the soundtrack is written in: MIDI note numbers and
// their frequencies, the modes the themes are in (the folk modes give the
// tunes their old-world colour — a mixolydian morning, a dorian skirmish, a
// phrygian crypt), and scale degrees resolved to notes. A melody or a chord
// names degrees of its theme's mode, never absolute pitches, so a theme
// moves key by changing its tonic. Pure.

export const MUSIC_MODE_IDS = [
  "ionian",
  "dorian",
  "phrygian",
  "lydian",
  "mixolydian",
  "aeolian",
  "harmonic_minor",
  "phrygian_dominant",
] as const satisfies readonly string[];

export type MusicModeId = (typeof MUSIC_MODE_IDS)[number];

/** Each mode's seven steps, in semitones above its tonic. */
export const MUSIC_MODES: Readonly<Record<MusicModeId, readonly number[]>> = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  phrygian_dominant: [0, 1, 4, 5, 7, 8, 10],
};

/** A MIDI note's frequency (A4 = 69 = 440 Hz, equal temperament). */
export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Steps in a mode: the seven degrees of an octave. */
export const DEGREES_PER_OCTAVE = 7 as const satisfies number;

/**
 * A scale step counted from the tonic (0 = the tonic, 7 = an octave up,
 * -1 = the leading degree below) as a MIDI note, plus `accidental`
 * semitones (a sharp or a flat written in the score).
 */
export function scaleStepToMidi(tonic_midi: number, mode: MusicModeId, step: number, accidental: number = 0): number {
  const steps: readonly number[] = MUSIC_MODES[mode];
  const octave: number = Math.floor(step / DEGREES_PER_OCTAVE);
  const within: number = step - octave * DEGREES_PER_OCTAVE;
  return tonic_midi + octave * 12 + steps[within]! + accidental;
}

/** A 1-based scale degree (1 the tonic … 7, 8 the octave) as a MIDI note. */
export function degreeToMidi(tonic_midi: number, mode: MusicModeId, degree: number, accidental: number = 0): number {
  return scaleStepToMidi(tonic_midi, mode, degree - 1, accidental);
}
