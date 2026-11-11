// under-the-old-stones.ts
//
// "Under the Old Stones" — the dungeons. E phrygian, its flattened second
// the sound of a crypt: a lone violin line over a low choir, creeping
// pizzicato, a held tonic in the basses and a heartbeat drum, a bell
// dripping somewhere in the dark. An uncleared dungeon keeps it stirring;
// a fight turns it to the phrygian dominant (the raised third — the
// desert-and-tomb scale) at full tilt, horns over the battle drums. Once
// the dungeon is cleared it settles to a slow lament.

import type { IMusicThemeDefinition } from "./MusicThemeDefinition";

export const UNDER_THE_OLD_STONES: IMusicThemeDefinition = {
  title: "Under the Old Stones",
  description: "The dungeons: a violin over a low choir, creeping pizzicato and a heartbeat drum, in E phrygian.",
  tonic: 64,
  mode: "phrygian",
  beats_per_bar: 4,
  tempo: { calm: 70, stirring: 96, battle: 150 },
  sections: {
    intro: { chords: "1 | 2 | 1 | 2" },
    a: {
      chords: "1 | 2 | 7 | 1 | 6 | 2 | 7 | 1",
      melody: "1h 3q 2q | 2h. rq | 4q. 3e 2q 1q | 1h. rq | 3q 5q 6q 5q | 6h 5q 4q | 4q 3q 2q 7,q | 1w",
    },
    b: {
      chords: "4 | 4 | 6 | 2 | 4 | 4 | 2 | 1",
      melody: "4q. 5e 6h | 5q 4q 3q 1q | 3q. 4e 5q 6q | 6h. rq | 1'q. 7e 6q 5q | 4h 5q 3q | 2h 3q 2q | 1w",
    },
    battle_a: {
      mode: "phrygian_dominant",
      chords: "1 | 2 | 1 | 2 | 4 | 2 | 7 | 1",
      melody:
        "1e 1e 3q 2e 1e 2q | 4q. 3e 2h | 1e 1e 5q 4e 3e 4q | 6q. 5e 4h | " +
        "4e 4e 1'q 7e 6e 5q | 6q 4q 6q 1'q | 7q 6q 4q 2q | 1h. rq",
    },
    battle_b: {
      mode: "phrygian_dominant",
      chords: "2 | 2 | 1 | 1 | 7 | 2 | 2 | 1",
      melody:
        "6q. 4e 6q 2'q | 2'q. 1'e 6h | 5q 3q 1q 3q | 5h. rq | " +
        "4q. 6e 7q 2'q | 6q 1'q 2'q 1'q | 6q 4q 3q 2q | 1w",
    },
  },
  calm_form: ["intro", "a", "b", "a"],
  battle_form: ["battle_a", "battle_b"],
  arrangements: {
    calm: {
      melody: { instrument: "strings_lead", octave: 0, velocity: 0.7 },
      harmony: { instrument: "choir", pattern: "sustain", octave: -1, velocity: 0.6 },
      arpeggio: { instrument: "harp", pattern: "sparse", octave: -1, velocity: 0.7 },
      bass: { instrument: "bass_bowed", pattern: "roots", octave: -2, velocity: 0.6 },
      sparkle: { instrument: "bell", pattern: "twinkle", octave: 1, velocity: 0.6 },
    },
    stirring: {
      melody: { instrument: "strings_lead", octave: 0, velocity: 0.9 },
      harmony: { instrument: "choir", pattern: "sustain", octave: -1, velocity: 0.55 },
      arpeggio: { instrument: "pizzicato", pattern: "ostinato_eighths", octave: -1, velocity: 0.75 },
      bass: { instrument: "bass_bowed", pattern: "pedal", octave: -2, velocity: 0.7 },
      percussion: { pattern: "heartbeat", velocity: 0.75 },
      sparkle: { instrument: "bell", pattern: "twinkle", octave: 1, velocity: 0.5 },
    },
    battle: {
      melody: { instrument: "horn", octave: 0, double: { instrument: "strings_lead", octave: 1, velocity: 0.85 } },
      harmony: { instrument: "brass", pattern: "stabs", octave: -1, velocity: 0.85 },
      arpeggio: { instrument: "staccato_strings", pattern: "ostinato_sixteenths", octave: -1, velocity: 0.7 },
      bass: { instrument: "bass_pluck", pattern: "driving", octave: -2, velocity: 0.75 },
      percussion: { pattern: "battle", velocity: 0.7 },
    },
  },
  reverb: 0.7,
};
