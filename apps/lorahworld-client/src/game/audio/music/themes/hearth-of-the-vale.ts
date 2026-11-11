// hearth-of-the-vale.ts
//
// "Hearth of the Vale" — the tutorial vale, where every story starts. A
// village dance in G major and three time: a flute's tune over a lute
// strumming the off-beats and a plucked bass on the downbeat (the
// oom-pah-pah of a fiddler's waltz), a frame drum and a shaker keeping it.
// Danger brings a harp and a tabor; a fight borrows the overworld's
// dorian skirmish, on G.

import { SKIRMISH_ARRANGEMENT, SKIRMISH_SECTIONS } from "./greenwold-morning";
import type { IMusicThemeDefinition } from "./MusicThemeDefinition";

export const HEARTH_OF_THE_VALE: IMusicThemeDefinition = {
  title: "Hearth of the Vale",
  description: "The tutorial vale: a village waltz on flute and lute, in G major.",
  tonic: 67,
  mode: "ionian",
  beats_per_bar: 3,
  tempo: { calm: 104, stirring: 116, battle: 144 },
  sections: {
    intro: { chords: "1 | 4 | 1 | 5" },
    a: {
      chords: "1 | 5 | 6 | 4 | 1 | 5 | 4 5 | 1",
      melody: "1q 3q 5q | 2'q. 1'e 7q | 6q 5q 3q | 3q 4q 6q | 5q 3q 5q | 1'q 7q 6q | 4q. 3e 2q | 1h.",
    },
    b: {
      chords: "4 | 1 | 4 | 5 | 6 | 3 | 2 5 | 1",
      melody: "1'q. 7e 6q | 5h 3q | 4q 6q 1'q | 2'h. | 3'q. 2'e 1'q | 7q 5q 3q | 6q. 2'e 7q | 1'h.",
    },
    ...SKIRMISH_SECTIONS,
  },
  calm_form: ["intro", "a", "b", "a"],
  battle_form: ["battle_a", "battle_b"],
  arrangements: {
    calm: {
      melody: { instrument: "flute", octave: 0, velocity: 0.85 },
      arpeggio: { instrument: "lute", pattern: "offbeat_strums", octave: -1, velocity: 0.75 },
      harmony: { instrument: "strings", pattern: "sustain", octave: -1, velocity: 0.45 },
      bass: { instrument: "bass_pluck", pattern: "waltz", octave: -2, velocity: 0.85 },
      percussion: { pattern: "soft_pulse", velocity: 0.55 },
    },
    stirring: {
      melody: { instrument: "flute", octave: 0, velocity: 0.95 },
      arpeggio: { instrument: "harp", pattern: "rolling", octave: -1, velocity: 0.8 },
      harmony: { instrument: "strings", pattern: "halves", octave: -1, velocity: 0.6 },
      bass: { instrument: "bass_pluck", pattern: "root_fifth", octave: -2, velocity: 0.85 },
      percussion: { pattern: "march", velocity: 0.7 },
    },
    battle: SKIRMISH_ARRANGEMENT,
  },
  reverb: 0.4,
  rest: { after_plays: 2, seconds: [40, 80] },
};
