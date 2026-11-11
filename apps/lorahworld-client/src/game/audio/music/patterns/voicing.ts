// voicing.ts
//
// Where a chord's notes sit for each part: close around a centre pitch for
// the held harmony (so one chord flows into the next by small steps rather
// than jumping in root position), and as a ladder up from the root for the
// arpeggios. Pure.

import type { IResolvedChord } from "../chord-notation";

/** The chord's tones, each moved by octaves into the octave starting `low`, low to high. */
export function voiceClose(chord: IResolvedChord, low: number): number[] {
  const voiced: number[] = chord.tones.map((tone) => {
    let midi: number = tone;
    while (midi < low) midi += 12;
    while (midi >= low + 12) midi -= 12;
    return midi;
  });
  return voiced.sort((a, b) => a - b);
}

/** The chord's root moved by octaves into the octave starting `low`. */
export function placeInOctave(midi: number, low: number): number {
  let placed: number = midi;
  while (placed < low) placed += 12;
  while (placed >= low + 12) placed -= 12;
  return placed;
}

/**
 * The chord climbing from its root (placed in the octave from `low`): its
 * tones in root position, then again an octave up — the rungs an arpeggio
 * steps along.
 */
export function chordLadder(chord: IResolvedChord, low: number): number[] {
  const root: number = placeInOctave(chord.root, low);
  const shift: number = root - chord.root;
  const tones: number[] = chord.tones.map((tone) => tone + shift);
  return [...tones, ...tones.map((tone) => tone + 12)];
}

/** The pitch a part's notes centre on: the tonic moved `octave` octaves, minus a fourth so the chord sits around it. */
export function partLow(tonic: number, octave: number): number {
  return tonic + octave * 12 - 5;
}
