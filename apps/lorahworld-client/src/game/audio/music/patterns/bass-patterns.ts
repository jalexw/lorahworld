// bass-patterns.ts
//
// The ground under the harmony: a root held through its chord, a root and
// fifth, the waltz's downbeat (root one bar, fifth the next), a walking
// line stepping toward the next chord, a fight's driving quavers leaping
// the octave, and the pedal that holds the tonic whatever moves above it
// (the dungeon's drone). Pure.

import type { MusicPattern } from "./arpeggio-patterns";
import { pushNote, type IMusicPatternBar, type IMusicPatternVoice } from "./music-note-event";
import { placeInOctave } from "./voicing";

/** The bass's octave: from a fifth under the part's tonic, so roots never jump more than that. */
function bassLow(bar: IMusicPatternBar, voice: IMusicPatternVoice): number {
  return bar.tonic + voice.octave * 12 - 7;
}

const roots: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    pushNote(out, bar, voice, span.beat, span.beats, placeInOctave(span.chord.bass, bassLow(bar, voice)), 0.8);
  }
};

const rootFifth: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    const root: number = placeInOctave(span.chord.bass, bassLow(bar, voice));
    if (span.beats < 2) {
      pushNote(out, bar, voice, span.beat, span.beats, root, 0.8);
      continue;
    }
    const first: number = span.beats === 3 ? 2 : span.beats / 2;
    pushNote(out, bar, voice, span.beat, first, root, 0.8);
    pushNote(out, bar, voice, span.beat + first, span.beats - first, root + 7, 0.62);
  }
};

/** Beat one only: the root on even bars, the fifth below on odd ones. */
const waltz: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    const root: number = placeInOctave(span.chord.bass, bassLow(bar, voice));
    const midi: number = span.beat === 0 && bar.bar_in_section % 2 === 1 ? root - 5 : root;
    pushNote(out, bar, voice, span.beat, 1, midi, 0.8);
  }
};

/** Crotchets: root, third, fifth, then a step leaning into the next chord's root. */
const walking: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    const low: number = bassLow(bar, voice);
    const root: number = placeInOctave(span.chord.bass, low);
    const shift: number = root - span.chord.root;
    const line: number[] = [root, (span.chord.tones[1] ?? span.chord.root) + shift, (span.chord.tones[2] ?? span.chord.root + 7) + shift];
    const next_root: number = placeInOctave(span.next.bass, low);
    const count: number = Math.round(span.beats);
    for (let i = 0; i < count; i++) {
      const last: boolean = i === count - 1 && count > 1;
      const midi: number = last ? next_root + (next_root > root ? -1 : 1) : line[i % line.length]!;
      pushNote(out, bar, voice, span.beat + i, 1, midi, i === 0 ? 0.8 : 0.62);
    }
  }
};

/** Quavers on the root, the octave above on the and of two and four. */
const driving: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    const root: number = placeInOctave(span.chord.bass, bassLow(bar, voice));
    for (let beat = span.beat; beat < span.beat + span.beats - 1e-6; beat += 0.5) {
      const octave_up: boolean = beat % 2 === 1.5;
      pushNote(out, bar, voice, beat, 0.45, octave_up ? root + 12 : root, beat % 1 === 0 ? 0.85 : 0.6);
    }
  }
};

/** The theme's tonic held under the whole bar. */
const pedal: MusicPattern = (bar, voice, out) => {
  pushNote(out, bar, voice, 0, bar.beats_per_bar, placeInOctave(bar.tonic, bassLow(bar, voice)), 0.75);
};

export const BASS_PATTERNS = {
  roots,
  root_fifth: rootFifth,
  waltz,
  walking,
  driving,
  pedal,
} as const satisfies Record<string, MusicPattern>;

export type BassPatternId = keyof typeof BASS_PATTERNS;
