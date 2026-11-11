// greenwold-morning.ts
//
// "Greenwold Morning" — the overworld by day. A bright folk tune in D
// mixolydian (the flattened seventh gives it its old-world lilt): a flute
// over a rolling harp, held strings and a plucked bass, the way a
// fantasy RPG's meadows sound. Danger close brings in a tabor's march and
// a walking bass; a fight turns it to D dorian at a gallop — horns and
// violins on the tune, brass stabs, driving strings and the battle drums.
// The battle sections are shared with the tutorial vale's theme.

import type { IMusicArrangement, IMusicSectionDefinition, IMusicThemeDefinition } from "./MusicThemeDefinition";

/** The skirmish in dorian, on whatever tonic the theme sets. */
export const SKIRMISH_SECTIONS = {
  battle_a: {
    mode: "dorian",
    beats_per_bar: 4,
    chords: "1 | 7 | 4 | 1 | 1 | 7 | 4 | 7",
    melody:
      "1e 1e 5q 4e 3e 4q | 5q. 4e 2h | 4e 4e 1'q 7e 6e 7q | 1'h 5h | " +
      "1e 1e 5q 4e 3e 4q | 5q. 6e 7q 5q | 4q 6q 1'q 2'q | 3'q 2'q 1'q 7q",
  },
  battle_b: {
    mode: "dorian",
    beats_per_bar: 4,
    chords: "3 | 7 | 4 | 1 | 3 | 7 | 4 | 5",
    melody:
      "3'q 1'e 7e 6q 5q | 7e 6e 5e 6e 7h | 1'q 7q 6q 4q | 5h. rq | " +
      "3'q 1'e 7e 6q 5q | 7e 6e 5e 6e 7q 2'q | 1'q. 7e 6q 7q | 2'q 1'q 5h",
  },
} as const satisfies Record<string, IMusicSectionDefinition>;

/** Horns and violins on the tune, brass stabs, driving strings and bass, the battle drums. */
export const SKIRMISH_ARRANGEMENT: IMusicArrangement = {
  melody: { instrument: "horn", octave: -1, double: { instrument: "strings_lead", octave: 0, velocity: 0.85 } },
  harmony: { instrument: "brass", pattern: "stabs", octave: -1, velocity: 0.85 },
  arpeggio: { instrument: "staccato_strings", pattern: "ostinato_sixteenths", octave: -1, velocity: 0.7 },
  bass: { instrument: "bass_pluck", pattern: "driving", octave: -2, velocity: 0.75 },
  percussion: { pattern: "battle", velocity: 0.7 },
};

export const GREENWOLD_MORNING: IMusicThemeDefinition = {
  title: "Greenwold Morning",
  description: "The overworld by day: a flute's folk tune over a rolling harp, in D mixolydian.",
  tonic: 74,
  mode: "mixolydian",
  beats_per_bar: 4,
  tempo: { calm: 88, stirring: 104, battle: 144 },
  sections: {
    intro: { chords: "1 | 7 | 4 | 1" },
    a: {
      chords: "1 | 7 | 4 | 1 | 1 | 7 | 4 5 | 1",
      melody:
        "1q 2e 3e 5h | 5q 4e 3e 2h | 1q 2e 3e 4q 3e 2e | 1h. 5,q | " +
        "1q 2e 3e 5q 6e 7e | 1'h 7q 5q | 6q 5e 4e 5q 3q | 2q. 3e 1h",
    },
    b: {
      chords: "4 | 1 | 6 | 7 | 4 | 1 | 7 | 1:s4 1",
      melody:
        "1'q. 7e 6q 5q | 6q 5e 3e 5h | 4q 3e 2e 3q 4q | 2h. 5q | " +
        "1'q. 7e 6q 1'q | 1'h 6q 5q | 7q 5e 4e 2h | 1w",
    },
    ...SKIRMISH_SECTIONS,
  },
  calm_form: ["intro", "a", "b", "a"],
  battle_form: ["battle_a", "battle_b"],
  arrangements: {
    calm: {
      melody: { instrument: "flute", octave: 0, velocity: 0.85 },
      arpeggio: { instrument: "harp", pattern: "rolling", octave: -1, velocity: 0.8 },
      harmony: { instrument: "strings", pattern: "sustain", octave: -1, velocity: 0.7 },
      bass: { instrument: "bass_pluck", pattern: "root_fifth", octave: -2, velocity: 0.8 },
    },
    stirring: {
      melody: { instrument: "flute", octave: 0, velocity: 0.95 },
      arpeggio: { instrument: "harp", pattern: "rolling", octave: -1, velocity: 0.85 },
      harmony: { instrument: "strings", pattern: "halves", octave: -1, velocity: 0.75 },
      bass: { instrument: "bass_pluck", pattern: "walking", octave: -2, velocity: 0.85 },
      percussion: { pattern: "march", velocity: 0.7 },
    },
    battle: SKIRMISH_ARRANGEMENT,
  },
  reverb: 0.45,
  rest: { after_plays: 2, seconds: [45, 100] },
};
