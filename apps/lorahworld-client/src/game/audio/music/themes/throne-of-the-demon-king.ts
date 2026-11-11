// throne-of-the-demon-king.ts
//
// "Throne of the Demon King" — the Demon King's Castle, the story's end.
// C harmonic minor with a Neapolitan D-flat for menace: a horn over a
// choir, low pizzicato and a pedal C, a war march on the great drums. At
// the fight it doubles in speed, the horns and violins over brass stabs
// and the war drums; with the castle cleared it is a solemn hymn.

import type { IMusicThemeDefinition } from "./MusicThemeDefinition";

export const THRONE_OF_THE_DEMON_KING: IMusicThemeDefinition = {
  title: "Throne of the Demon King",
  description: "The Demon King's Castle: a horn over a choir and the war drums, in C harmonic minor.",
  tonic: 72,
  mode: "harmonic_minor",
  beats_per_bar: 4,
  tempo: { calm: 68, stirring: 92, battle: 156 },
  sections: {
    intro: { chords: "1 | 6 | 1 | 5" },
    a: {
      chords: "1 | 6 | 4 | 5 | 1 | 6 | b2:M | 5",
      melody: "1h 3q. 2e | 1h 6,h | 4q. 3e 4q 6q | 5w | 1h 3q. 4e | 3h 1h | b2q 4q 6q 4q | 7,h 2h",
    },
    b: {
      chords: "6 | 6 | 4 | 4 | 1 | 1 | 5 | 5",
      melody: "6q. 1'e 3'h | 1'h 6h | 4q. 6e 1'h | 6h. 5q | 5q. 3e 1h | 3q 4q 5q 6q | 7h 2'h | 5w",
    },
    battle_a: {
      chords: "1 | 1 | 6 | 5 | 1 | 1 | 4 | 5",
      melody:
        "1e 1e 1e 3e 5q 1'q | 7q. 1'e 5h | 6e 6e 6e 1'e 3'q 1'q | 7q. 6e 5h | " +
        "1e 1e 1e 3e 5q 1'q | 3'q. 2'e 1'q 5q | 4q 6q 1'q 6q | 7h 5h",
    },
    battle_b: {
      chords: "6 | 4 | b2:M | 5 | 6 | 4 | 5 | 5",
      melody:
        "3'q. 1'e 6q 1'q | 6q. 4e 1q 4q | 6q 4q b2q 4q | 5h 7,h | " +
        "3'q. 1'e 6q 3'q | 4'q. 3'e 1'q 6q | 7e 1'e 2'q 7q 5q | 2'h 7h",
    },
  },
  calm_form: ["intro", "a", "b", "a"],
  battle_form: ["battle_a", "battle_b"],
  arrangements: {
    calm: {
      melody: { instrument: "strings_lead", octave: -1, velocity: 0.7 },
      harmony: { instrument: "choir", pattern: "sustain", octave: -1, velocity: 0.6 },
      arpeggio: { instrument: "harp", pattern: "broken", octave: -1, velocity: 0.6 },
      bass: { instrument: "bass_bowed", pattern: "roots", octave: -2, velocity: 0.6 },
    },
    stirring: {
      melody: { instrument: "horn", octave: -1, velocity: 0.85 },
      harmony: { instrument: "choir", pattern: "sustain", octave: -1, velocity: 0.65 },
      arpeggio: { instrument: "pizzicato", pattern: "ostinato_eighths", octave: -2, velocity: 0.75 },
      bass: { instrument: "bass_bowed", pattern: "pedal", octave: -2, velocity: 0.75 },
      percussion: { pattern: "war_march", velocity: 0.8 },
    },
    battle: {
      melody: { instrument: "horn", octave: -1, double: { instrument: "strings_lead", octave: 0, velocity: 0.85 } },
      harmony: { instrument: "brass", pattern: "stabs", octave: -1, velocity: 0.85 },
      arpeggio: { instrument: "staccato_strings", pattern: "ostinato_sixteenths", octave: -2, velocity: 0.75 },
      bass: { instrument: "bass_pluck", pattern: "driving", octave: -2, velocity: 0.8 },
      percussion: { pattern: "war_drums", velocity: 0.8 },
    },
  },
  reverb: 0.65,
};
