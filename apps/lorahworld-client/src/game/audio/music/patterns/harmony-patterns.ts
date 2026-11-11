// harmony-patterns.ts
//
// The held chords and the struck ones: a pad sustaining each chord close
// around its part's centre, the same on minims, syncopated brass stabs and
// the strings' repeated quavers that drive a fight. Pure.

import type { MusicPattern } from "./arpeggio-patterns";
import { pushNote } from "./music-note-event";
import { partLow, voiceClose } from "./voicing";

/** Each chord held for its whole span. */
const sustain: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    for (const midi of voiceClose(span.chord, partLow(bar.tonic, voice.octave))) {
      pushNote(out, bar, voice, span.beat, span.beats, midi, 0.7);
    }
  }
};

/** Each chord struck again halfway through its span. */
const halves: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    const half: number = span.beats / 2;
    for (const midi of voiceClose(span.chord, partLow(bar.tonic, voice.octave))) {
      pushNote(out, bar, voice, span.beat, half, midi, 0.7);
      pushNote(out, bar, voice, span.beat + half, half, midi, 0.55);
    }
  }
};

/** Short chords on one, the and of two, and four: the fight's syncopated brass. */
const stabs: MusicPattern = (bar, voice, out) => {
  const hits: readonly number[] = bar.beats_per_bar === 3 ? [0, 1.5] : [0, 1.5, 3];
  for (const span of bar.spans) {
    for (const hit of hits) {
      if (hit < span.beat || hit >= span.beat + span.beats) {
        continue;
      }
      for (const midi of voiceClose(span.chord, partLow(bar.tonic, voice.octave))) {
        pushNote(out, bar, voice, hit, 0.4, midi, hit === 0 ? 0.85 : 0.65);
      }
    }
  }
};

/** The chord on every quaver, short, accented on the beat. */
const pulse: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    const chord: number[] = voiceClose(span.chord, partLow(bar.tonic, voice.octave));
    for (let beat = span.beat; beat < span.beat + span.beats - 1e-6; beat += 0.5) {
      const on_beat: boolean = beat % 1 === 0;
      for (const midi of chord) {
        pushNote(out, bar, voice, beat, 0.35, midi, on_beat ? 0.7 : 0.45);
      }
    }
  }
};

export const HARMONY_PATTERNS = {
  sustain,
  halves,
  stabs,
  pulse,
} as const satisfies Record<string, MusicPattern>;

export type HarmonyPatternId = keyof typeof HARMONY_PATTERNS;
