// percussion-patterns.ts
//
// The drums by name, a bar at a time: a frame drum's soft pulse for the
// road (a waltz's one-two-three in three time), a dungeon's heartbeat, a
// march, the battle groove (timpani on the chord's root, toms, the tabor's
// backbeat, a shaker, a crash opening each section and a tom fill and a
// cymbal swell rising out of its last bar) and the Demon King's war drums.
// Each hit names its own instrument. Pure.

import type { MusicInstrumentId } from "../instruments/registry";
import { getMusicInstrument } from "../instruments/registry";
import { isLastBarOfSection, pushNote, type IMusicNoteEvent, type IMusicPatternBar } from "./music-note-event";
import { placeInOctave } from "./voicing";

export type PercussionPattern = (bar: IMusicPatternBar, velocity: number, out: IMusicNoteEvent[]) => void;

/** Drum pitches (MIDI): the skins' fundamentals before their pitch drop. */
const FRAME_DRUM = 43;
const TOM_HIGH = 50;
const TOM_LOW = 43;
const HEART_DRUM = 40;
const WAR_DRUM = 33;
const SNARE = 55;
const UNPITCHED = 60;
/** The timpani are tuned to the chord's root within this octave. */
const TIMPANI_LOW = 40;

function hitter(bar: IMusicPatternBar, velocity: number, out: IMusicNoteEvent[]) {
  return (instrument: MusicInstrumentId, beat: number, midi: number, level: number): void => {
    if (beat < 0 || beat >= bar.beats_per_bar) {
      return;
    }
    pushNote(out, bar, { layer: "percussion", instrument, octave: 0, velocity }, beat, 0.25, midi, level);
  };
}

function timpaniRoot(bar: IMusicPatternBar, beat: number): number {
  const span = bar.spans.find((candidate) => beat >= candidate.beat && beat < candidate.beat + candidate.beats) ?? bar.spans[0]!;
  return placeInOctave(span.chord.root, TIMPANI_LOW);
}

/** The swell is timed to crest exactly on the next bar's downbeat. */
function swellIntoNextBar(bar: IMusicPatternBar, hit: ReturnType<typeof hitter>): void {
  const attack: number = getMusicInstrument("cymbal_swell").envelope.attack_seconds;
  hit("cymbal_swell", bar.beats_per_bar - attack / bar.seconds_per_beat, UNPITCHED, 0.8);
}

/** Sixteenths of toms from `from_beat` to the bar's end, falling in pitch and rising in force. */
function tomFill(bar: IMusicPatternBar, hit: ReturnType<typeof hitter>, from_beat: number): void {
  const count: number = Math.round((bar.beats_per_bar - from_beat) / 0.25);
  for (let i = 0; i < count; i++) {
    const midi: number = Math.round(TOM_HIGH - ((TOM_HIGH - TOM_LOW) * i) / Math.max(1, count - 1));
    hit("tom", from_beat + i * 0.25, midi, 0.45 + (0.45 * i) / count);
  }
}

const softPulse: PercussionPattern = (bar, velocity, out) => {
  const hit = hitter(bar, velocity, out);
  hit("frame_drum", 0, FRAME_DRUM, 0.8);
  if (bar.beats_per_bar === 3) {
    hit("shaker", 1, UNPITCHED, 0.35);
    hit("shaker", 2, UNPITCHED, 0.35);
    return;
  }
  hit("frame_drum", 2, FRAME_DRUM, 0.55);
  for (const beat of [0.5, 1.5, 2.5, 3.5]) hit("shaker", beat, UNPITCHED, 0.4);
  for (const beat of [1, 3]) hit("shaker", beat, UNPITCHED, 0.22);
};

const heartbeat: PercussionPattern = (bar, velocity, out) => {
  const hit = hitter(bar, velocity, out);
  hit("tom", 0, HEART_DRUM, 0.7);
  hit("tom", 0.4, HEART_DRUM, 0.45);
  if (bar.beats_per_bar === 4) {
    hit("tom", 2, HEART_DRUM, 0.5);
    hit("tom", 2.4, HEART_DRUM, 0.3);
  }
};

const march: PercussionPattern = (bar, velocity, out) => {
  const hit = hitter(bar, velocity, out);
  hit("frame_drum", 0, FRAME_DRUM, 0.75);
  if (bar.beats_per_bar === 3) {
    hit("snare", 1, SNARE, 0.4);
    hit("snare", 2, SNARE, 0.4);
  } else {
    hit("frame_drum", 2, FRAME_DRUM, 0.55);
    hit("snare", 1, SNARE, 0.5);
    if (!isLastBarOfSection(bar)) {
      hit("snare", 3, SNARE, 0.5);
    }
  }
  if (isLastBarOfSection(bar)) {
    const from: number = bar.beats_per_bar - 1;
    for (let i = 0; i < 4; i++) hit("snare", from + i * 0.25, SNARE, 0.3 + 0.12 * i);
  }
};

const battle: PercussionPattern = (bar, velocity, out) => {
  const hit = hitter(bar, velocity, out);
  const last: boolean = isLastBarOfSection(bar);
  if (bar.bar_in_section === 0) {
    hit("cymbal", 0, UNPITCHED, 0.9);
  }
  hit("timpani", 0, timpaniRoot(bar, 0), 1);
  const groove: readonly (readonly [number, number])[] =
    bar.beats_per_bar === 3 ? [[0, 0.9], [1.5, 0.6]] : [[0, 0.9], [1.5, 0.6], [2, 0.8], [3.5, 0.55]];
  for (const [beat, level] of groove) {
    if (!last || beat < 2) hit("tom", beat, TOM_LOW, level);
  }
  if (bar.beats_per_bar === 4) {
    hit("timpani", 2, timpaniRoot(bar, 2), 0.7);
  }
  for (let beat = 1; beat < bar.beats_per_bar; beat += bar.beats_per_bar === 3 ? 1 : 2) {
    hit("snare", beat, SNARE, 0.8);
  }
  for (let beat = 0; beat < bar.beats_per_bar; beat += 0.5) {
    hit("shaker", beat, UNPITCHED, beat % 1 === 0 ? 0.25 : 0.4);
  }
  if (last) {
    tomFill(bar, hit, 2);
    swellIntoNextBar(bar, hit);
  }
};

const warDrums: PercussionPattern = (bar, velocity, out) => {
  const hit = hitter(bar, velocity, out);
  const last: boolean = isLastBarOfSection(bar);
  if (bar.bar_in_section === 0) {
    hit("cymbal", 0, UNPITCHED, 0.9);
  }
  const boom: readonly (readonly [number, number])[] = [[0, 1], [0.5, 0.5], [1.5, 0.7], [2, 0.95], [3, 0.6], [3.5, 0.7]];
  for (const [beat, level] of boom) {
    if (!last || beat < 2) hit("war_drum", beat, WAR_DRUM, level);
  }
  hit("timpani", 0, timpaniRoot(bar, 0), 0.9);
  hit("timpani", 2, timpaniRoot(bar, 2), 0.7);
  hit("snare", 1, SNARE, 0.6);
  hit("snare", 3, SNARE, 0.6);
  if (last) {
    tomFill(bar, hit, 2);
    swellIntoNextBar(bar, hit);
  }
};

const warMarch: PercussionPattern = (bar, velocity, out) => {
  const hit = hitter(bar, velocity, out);
  hit("war_drum", 0, WAR_DRUM, 0.8);
  hit("timpani", 0, timpaniRoot(bar, 0), 0.45);
  if (isLastBarOfSection(bar)) {
    for (let beat = 2; beat < bar.beats_per_bar; beat += 0.5) hit("war_drum", beat, WAR_DRUM, 0.4 + 0.12 * (beat - 2));
    return;
  }
  hit("war_drum", 2, WAR_DRUM, 0.6);
  hit("snare", 3.5, SNARE, 0.25);
};

export const PERCUSSION_PATTERNS = {
  soft_pulse: softPulse,
  heartbeat,
  march,
  battle,
  war_drums: warDrums,
  war_march: warMarch,
} as const satisfies Record<string, PercussionPattern>;

export type PercussionPatternId = keyof typeof PERCUSSION_PATTERNS;
