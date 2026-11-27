// social-sound-effects.ts
//
// The social sounds — a whisper arriving from another player — as synth
// recipes like the rest, spread into the registry in sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The social sound effects' ids (members of `SoundEffectId`). */
export type SocialSoundEffectId = "whisper_received";

/** One soft bell note: a sine with a quiet octave shimmer over it. */
function bell(delay_seconds: number, pitch_hz: number, peak_gain: number) {
  return [
    {
      kind: "tone",
      waveform: "sine",
      frequency: { start_hz: pitch_hz, end_hz: pitch_hz },
      delay_seconds,
      duration_seconds: 0.42,
      attack_seconds: 0.01,
      peak_gain,
    },
    {
      kind: "tone",
      waveform: "sine",
      frequency: { start_hz: pitch_hz * 2, end_hz: pitch_hz * 2 },
      delay_seconds,
      duration_seconds: 0.25,
      attack_seconds: 0.01,
      peak_gain: peak_gain * 0.25,
    },
  ] as const;
}

export const SOCIAL_SOUND_EFFECTS = {
  // A whisper for you: two gentle bell notes rising a fourth (A5, D6) —
  // noticeable over the battle music (between the equip swish and the heal
  // chime), never a fright
  whisper_received: {
    layers: [...bell(0, 880, 0.17), ...bell(0.12, 1174.66, 0.15)],
  },
} as const satisfies Record<SocialSoundEffectId, SoundEffectDefinition>;
