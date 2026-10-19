// strike-sound-effects.ts
//
// The sounds of the sword's and the battleaxe's strikes, one per strike
// (see `game/combat/strike-animations.ts`), as synth recipes like the rest
// and spread into the registry in sound-effects.ts: the sword's in
// sword-strike-sound-effects.ts, the battleaxe's in
// axe-strike-sound-effects.ts. Each is timed to its strike's clip: played
// at the click, its whoosh rises through the swing and its blow (a thud, a
// chunk, a boom) lands with the clip's impact keyframe — so a heavy blow
// sounds heavy without waiting on the server.

import {
  SWORD_STRIKE_SOUND_EFFECTS,
  type SwordStrikeSoundEffectId,
} from "./sword-strike-sound-effects";
import {
  AXE_STRIKE_SOUND_EFFECTS,
  type AxeStrikeSoundEffectId,
} from "./axe-strike-sound-effects";

/** The strike sound effects' ids (members of `SoundEffectId`). */
export type StrikeSoundEffectId = SwordStrikeSoundEffectId | AxeStrikeSoundEffectId;

export const STRIKE_SOUND_EFFECTS = {
  ...SWORD_STRIKE_SOUND_EFFECTS,
  ...AXE_STRIKE_SOUND_EFFECTS,
} as const;
