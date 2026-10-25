// ambient-calls.ts
//
// The registry of occasional calls: each kind's recipe (built fresh, varied
// at random, every call) and where it is heard from — a random place across
// the stereo field (birds, crickets), the side the campfire is on, or into
// the cave's echo (drips). A new kind of call is one entry here, its
// countdown in `../ambient-call-timers.ts` and its density in the mixer.

import type { SoundEffectDefinition } from "../../SoundEffectDefinition";
import type { AmbientCallKind } from "../ambient-call-timers";
import { birdCallRecipe } from "./bird-calls";
import { campfireCrackleRecipe, caveDripRecipe, cricketChirpRecipe } from "./night-and-fire-calls";

/** Where a call is heard from: anywhere round, toward the campfire, or off the cave walls. */
export type AmbientCallPlacement = "scattered" | "campfire" | "echo";

export interface IAmbientCallDefinition {
  /** A fresh call at a loudness in (0, 1]. */
  recipe: (random: () => number, loudness: number) => SoundEffectDefinition;
  placement: AmbientCallPlacement;
}

export const AMBIENT_CALLS: Readonly<Record<AmbientCallKind, IAmbientCallDefinition>> = {
  birds: { recipe: (random, loudness) => birdCallRecipe(random, loudness), placement: "scattered" },
  crickets: { recipe: cricketChirpRecipe, placement: "scattered" },
  crackles: { recipe: campfireCrackleRecipe, placement: "campfire" },
  drips: { recipe: caveDripRecipe, placement: "echo" },
};
