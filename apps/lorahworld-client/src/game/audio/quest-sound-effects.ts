// quest-sound-effects.ts
//
// The quests' sounds (see @lorahworld/common/Quests) — taking one on from a
// villager, and handing one in — as synth recipes like the rest, spread into
// the registry in sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The quests' sound effects' ids (members of `SoundEffectId`). */
export type QuestSoundEffectId = "quest_accepted" | "quest_complete";

/** A plucked note of the quest motif: a warm triangle with a soft sine under it. */
function note(hz: number, delay_seconds: number, duration_seconds: number, peak_gain: number) {
  return [
    {
      kind: "tone",
      waveform: "triangle",
      frequency: { start_hz: hz, end_hz: hz },
      delay_seconds,
      duration_seconds,
      attack_seconds: 0.01,
      peak_gain,
    },
    {
      kind: "tone",
      waveform: "sine",
      frequency: { start_hz: hz / 2, end_hz: hz / 2 },
      delay_seconds,
      duration_seconds: duration_seconds * 1.2,
      attack_seconds: 0.02,
      peak_gain: peak_gain * 0.5,
    },
  ] as const;
}

export const QUEST_SOUND_EFFECTS = {
  // A quest taken on: a rising fourth, like a horn calling out to the road
  quest_accepted: {
    layers: [...note(392, 0, 0.18, 0.14), ...note(523, 0.14, 0.4, 0.15)],
  },
  // A quest handed in: a bright rising triad and its octave, a little fanfare
  quest_complete: {
    layers: [
      ...note(523, 0, 0.16, 0.13),
      ...note(659, 0.12, 0.16, 0.13),
      ...note(784, 0.24, 0.18, 0.14),
      ...note(1047, 0.38, 0.5, 0.15),
    ],
  },
} as const satisfies Record<QuestSoundEffectId, SoundEffectDefinition>;
