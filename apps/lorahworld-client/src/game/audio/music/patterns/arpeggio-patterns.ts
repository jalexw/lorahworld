// arpeggio-patterns.ts
//
// The moving accompaniment under a tune, by name: a harp rolling up and
// down the chord in quavers, a sparser broken chord in crotchets, a
// night's few notes a bar, a lute's waltz strums ("oom-pah-pah" with the
// bass on the downbeat), and the strings' driving ostinatos for a fight.
// Each writes its notes for every chord span of the bar. Pure.

import {
  isLastBarOfSection,
  pushNote,
  type IMusicNoteEvent,
  type IMusicPatternBar,
  type IMusicPatternVoice,
} from "./music-note-event";
import { chordLadder, partLow, voiceClose } from "./voicing";

export type MusicPattern = (bar: IMusicPatternBar, voice: IMusicPatternVoice, out: IMusicNoteEvent[]) => void;

/** Up and back down the ladder, a rung a quaver. */
const ROLLING_RUNGS = [0, 1, 2, 3, 4, 3, 2, 1] as const;
/** A creeping figure round the root: the dungeon's pizzicato. */
const OSTINATO_EIGHTH_RUNGS = [0, 2, 0, 3, 0, 2, 0, 1] as const;
/** A fight's sixteenths hammering the root under the fifth and the octave. */
const OSTINATO_SIXTEENTH_RUNGS = [0, 0, 2, 0, 3, 0, 2, 0] as const;

function stepped(rungs: readonly number[], step_beats: number, accent_every: number): MusicPattern {
  return (bar, voice, out) => {
    for (const span of bar.spans) {
      const ladder: number[] = chordLadder(span.chord, partLow(bar.tonic, voice.octave));
      const count: number = Math.round(span.beats / step_beats);
      for (let i = 0; i < count; i++) {
        const midi: number = ladder[rungs[i % rungs.length]! % ladder.length]!;
        const accented: boolean = (span.beat + i * step_beats) % accent_every === 0;
        pushNote(out, bar, voice, span.beat + i * step_beats, step_beats, midi, accented ? 0.8 : 0.58);
      }
    }
  };
}

/** Crotchets: root, fifth, octave, fifth — the broken chord. */
const broken: MusicPattern = (bar, voice, out) => {
  const rungs = [0, 2, 3, 2] as const;
  for (const span of bar.spans) {
    const ladder: number[] = chordLadder(span.chord, partLow(bar.tonic, voice.octave));
    for (let i = 0; i < Math.round(span.beats); i++) {
      pushNote(out, bar, voice, span.beat + i, 1, ladder[rungs[i % rungs.length]!]!, i === 0 ? 0.75 : 0.55);
    }
  }
};

/** A few notes a bar, unhurried: the root, then the fifth and the tenth a little after. */
const sparse: MusicPattern = (bar, voice, out) => {
  for (const span of bar.spans) {
    const ladder: number[] = chordLadder(span.chord, partLow(bar.tonic, voice.octave));
    pushNote(out, bar, voice, span.beat, span.beats, ladder[0]!, 0.7);
    if (span.beats >= 2) {
      pushNote(out, bar, voice, span.beat + 1, span.beats - 1, ladder[2]!, 0.5);
      pushNote(out, bar, voice, span.beat + 1.5, span.beats - 1.5, ladder[4]!, 0.45);
    }
  }
};

/** The chord strummed off the beat (beats two and three of a waltz; two and four of a march), each string a hair after the last. */
const offbeatStrums: MusicPattern = (bar, voice, out) => {
  const strum_beats: number = 0.03;
  for (const span of bar.spans) {
    const chord: number[] = voiceClose(span.chord, partLow(bar.tonic, voice.octave) + 5);
    const hits: number[] = bar.beats_per_bar === 3 ? [1, 2] : [1, 3];
    for (const hit of hits) {
      if (hit < span.beat || hit >= span.beat + span.beats) {
        continue;
      }
      chord.forEach((midi, string) => {
        pushNote(out, bar, voice, hit + string * strum_beats, 0.6, midi, 0.55);
      });
    }
  }
};

/** Driving sixteenths, opening into a rising run over the section's last bar. */
const sixteenths: MusicPattern = (bar, voice, out) => {
  if (!isLastBarOfSection(bar)) {
    stepped(OSTINATO_SIXTEENTH_RUNGS, 0.25, 1)(bar, voice, out);
    return;
  }
  const last = bar.spans[bar.spans.length - 1]!;
  const ladder: number[] = chordLadder(last.chord, partLow(bar.tonic, voice.octave));
  const count: number = Math.round(bar.beats_per_bar / 0.25);
  for (let i = 0; i < count; i++) {
    const rung: number = Math.min(ladder.length - 1, Math.floor((i / count) * ladder.length));
    pushNote(out, bar, voice, i * 0.25, 0.25, ladder[rung]!, 0.55 + (0.35 * i) / count);
  }
};

export const ARPEGGIO_PATTERNS = {
  rolling: stepped(ROLLING_RUNGS, 0.5, 1),
  broken,
  sparse,
  offbeat_strums: offbeatStrums,
  ostinato_eighths: stepped(OSTINATO_EIGHTH_RUNGS, 0.5, 2),
  ostinato_sixteenths: sixteenths,
} as const satisfies Record<string, MusicPattern>;

export type ArpeggioPatternId = keyof typeof ARPEGGIO_PATTERNS;
