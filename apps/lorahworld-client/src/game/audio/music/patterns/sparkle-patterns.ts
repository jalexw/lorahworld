// sparkle-patterns.ts
//
// The glints over the top: a bell picking a chord tone now and then at a
// random quaver (the night's stars, a crypt's dripping), and a chime on the
// downbeat every other bar. Pure.

import type { MusicPattern } from "./arpeggio-patterns";
import { pushNote } from "./music-note-event";
import { chordLadder, partLow } from "./voicing";

/** How likely a bar is to get a glint, and a second one. */
const TWINKLE_CHANCE = 0.7;
const SECOND_TWINKLE_CHANCE = 0.35;
/** The rungs of the chord's ladder a glint picks from: root position and the octave above. */
const TWINKLE_RUNGS = 4;

const twinkle: MusicPattern = (bar, voice, out) => {
  const glints: number = bar.random() < TWINKLE_CHANCE ? (bar.random() < SECOND_TWINKLE_CHANCE ? 2 : 1) : 0;
  const quavers: number = bar.beats_per_bar * 2;
  for (let i = 0; i < glints; i++) {
    const beat: number = Math.floor(bar.random() * quavers) / 2;
    const span = bar.spans.find((candidate) => beat >= candidate.beat && beat < candidate.beat + candidate.beats) ?? bar.spans[0]!;
    const ladder: number[] = chordLadder(span.chord, partLow(bar.tonic, voice.octave));
    // A chord tone of the octave above the part's root (its rung four is that root again)
    pushNote(out, bar, voice, beat, 1, ladder[Math.floor(bar.random() * TWINKLE_RUNGS)]!, 0.4 + 0.3 * bar.random());
  }
};

const chime: MusicPattern = (bar, voice, out) => {
  if (bar.bar_in_section % 2 !== 0) {
    return;
  }
  const span = bar.spans[0]!;
  pushNote(out, bar, voice, 0, bar.beats_per_bar, chordLadder(span.chord, partLow(bar.tonic, voice.octave))[0]!, 0.6);
};

export const SPARKLE_PATTERNS = {
  twinkle,
  chime,
} as const satisfies Record<string, MusicPattern>;

export type SparklePatternId = keyof typeof SPARKLE_PATTERNS;
