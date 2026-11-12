// music-note-event.ts
//
// What the arranger hands the performance: notes timed in beats from their
// bar's start, each on a layer of the mix (its own pan and hall send) and
// played by an instrument — and the bar the accompaniment patterns read
// (its chords resolved to notes, where it falls in its section, the
// randomness that varies it). Pure types and the one helper every pattern
// writes its notes through.

import type { IResolvedChord } from "../chord-notation";
import type { MusicInstrumentId } from "../instruments/registry";

export const MUSIC_LAYER_IDS = [
  "melody",
  "counter",
  "harmony",
  "arpeggio",
  "bass",
  "percussion",
  "sparkle",
] as const satisfies readonly string[];

export type MusicLayerId = (typeof MUSIC_LAYER_IDS)[number];

export interface IMusicNoteEvent {
  layer: MusicLayerId;
  instrument: MusicInstrumentId;
  /** Beats into its bar. */
  beat: number;
  /** Written length, in beats. */
  beats: number;
  midi: number;
  /** In [0, 1]. */
  velocity: number;
}

/** One chord's share of a bar, and the chord after it (a walking bass leans toward it). */
export interface IMusicChordSpan {
  readonly beat: number;
  readonly beats: number;
  readonly chord: IResolvedChord;
  readonly next: IResolvedChord;
}

export interface IMusicPatternBar {
  readonly spans: readonly IMusicChordSpan[];
  readonly beats_per_bar: number;
  /** Which bar of its section this is (0 the first), and how many the section has. */
  readonly bar_in_section: number;
  readonly section_bars: number;
  /** The theme's tonic (a pedal holds it whatever the chord). */
  readonly tonic: number;
  /** The tempo this bar is played at (a cymbal swell is timed in seconds). */
  readonly seconds_per_beat: number;
  readonly random: () => number;
}

/** Who plays a pattern: the layer, the instrument, its octave from the tonic's, and how hard. */
export interface IMusicPatternVoice {
  readonly layer: MusicLayerId;
  readonly instrument: MusicInstrumentId;
  readonly octave: number;
  readonly velocity: number;
}

/** How much a played note's velocity wavers, so no two bars hit quite alike. */
export const VELOCITY_JITTER = 0.08 as const satisfies number;

/** Write a note, its velocity scaled by the voice's and wavering a little. */
export function pushNote(
  out: IMusicNoteEvent[],
  bar: IMusicPatternBar,
  voice: IMusicPatternVoice,
  beat: number,
  beats: number,
  midi: number,
  velocity: number,
): void {
  const jitter: number = (bar.random() * 2 - 1) * VELOCITY_JITTER;
  out.push({
    layer: voice.layer,
    instrument: voice.instrument,
    beat,
    beats,
    midi,
    velocity: Math.min(1, Math.max(0.05, velocity * voice.velocity + jitter)),
  });
}

/** Whether this is the last bar of its section (where fills go). */
export function isLastBarOfSection(bar: IMusicPatternBar): boolean {
  return bar.bar_in_section === bar.section_bars - 1;
}
