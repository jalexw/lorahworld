// lanternlight.ts
//
// "Lanternlight" — the overworld by night. A slow waltz in A aeolian: an
// ocarina over a harp, soft strings and a bowed bass, with bells glinting
// now and then like the stars coming out. Monsters about bring a
// heartbeat drum and a choir; a fight breaks into four time — horns and
// violins, pizzicato sixteenths, the battle drums — leaning on the major
// dominant (the raised seventh) for its pull home.

import type { IMusicThemeDefinition } from "./MusicThemeDefinition";

export const LANTERNLIGHT: IMusicThemeDefinition = {
  title: "Lanternlight",
  description: "The overworld by night: an ocarina's waltz over a harp, with bells like stars, in A aeolian.",
  tonic: 69,
  mode: "aeolian",
  beats_per_bar: 3,
  tempo: { calm: 74, stirring: 86, battle: 138 },
  sections: {
    intro: { chords: "1 | 6 | 1 | 6" },
    a: {
      chords: "1 | 6 | 3 | 7 | 1 | 6 | 4 | 5",
      melody: "1'q. 7e 5q | 6h 1'q | 7q. 6e 5q | 4h. | 1'q. 7e 5q | 6q 1'q 3'q | 2'q. 1'e 6q | 5h.",
    },
    b: {
      chords: "6 | 7 | 1 | 1 | 6 | 7 | 4 | 5:M",
      melody: "3'h 1'q | 2'h 7q | 1'q 2'e 1'e 7q | 5h. | 6q 1'q 3'q | 2'q. 1'e 7q | 6q 4q 6q | 5h #7q",
    },
    battle_a: {
      beats_per_bar: 4,
      chords: "1 | 6 | 7 | 1 | 1 | 6 | 4 | 5:M",
      melody:
        "1e 2e 3q 5q 3q | 4e 3e 1q 6,h | 7,e 1e 2q 4q 2q | 3q. 2e 1h | " +
        "1e 2e 3q 5q 1'q | 6q 5e 4e 3q 1q | 2q 4q 6q 4q | 5h #7,q 2q",
    },
    battle_b: {
      beats_per_bar: 4,
      chords: "6 | 7 | 3 | 1 | 6 | 7 | 5:M | 5:M",
      melody:
        "1'q. 6e 3'q 1'q | 7q. 5e 2'q 7q | 1'e 7e 5e 3e 5h | 1h. rq | " +
        "1'q. 6e 3'q 1'q | 2'q. 1'e 7q 2'q | #7e 1'e 2'q 5q #7q | 5h #7h",
    },
  },
  calm_form: ["intro", "a", "b", "a"],
  battle_form: ["battle_a", "battle_b"],
  arrangements: {
    calm: {
      melody: { instrument: "ocarina", octave: -1, velocity: 0.85 },
      arpeggio: { instrument: "harp", pattern: "rolling", octave: -1, velocity: 0.7 },
      harmony: { instrument: "strings", pattern: "sustain", octave: -1, velocity: 0.55 },
      bass: { instrument: "bass_bowed", pattern: "roots", octave: -2, velocity: 0.6 },
      sparkle: { instrument: "bell", pattern: "twinkle", octave: 1, velocity: 0.7 },
    },
    stirring: {
      melody: { instrument: "ocarina", octave: -1, velocity: 0.95 },
      arpeggio: { instrument: "harp", pattern: "rolling", octave: -1, velocity: 0.75 },
      harmony: { instrument: "choir", pattern: "sustain", octave: -1, velocity: 0.65 },
      bass: { instrument: "bass_pluck", pattern: "root_fifth", octave: -2, velocity: 0.8 },
      percussion: { pattern: "heartbeat", velocity: 0.7 },
      sparkle: { instrument: "bell", pattern: "twinkle", octave: 1, velocity: 0.55 },
    },
    battle: {
      melody: { instrument: "horn", octave: -1, double: { instrument: "strings_lead", octave: 0, velocity: 0.85 } },
      harmony: { instrument: "strings", pattern: "pulse", octave: -1, velocity: 0.75 },
      arpeggio: { instrument: "pizzicato", pattern: "ostinato_sixteenths", octave: -1, velocity: 0.8 },
      bass: { instrument: "bass_pluck", pattern: "driving", octave: -2, velocity: 0.75 },
      percussion: { pattern: "battle", velocity: 0.7 },
    },
  },
  reverb: 0.6,
  rest: { after_plays: 2, seconds: [60, 120] },
};
