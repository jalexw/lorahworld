// fishing-hint.ts
//
// What the HUD says under the crosshair while a fishing rod is in hand:
// how to cast where it is aimed — or why it cannot be cast there — how to
// reel in a line out, and, loudest, that a fish is biting. Pure.

import {
  FISHING_CAST_REFUSAL_MESSAGES,
  type TFishingCastCheck,
} from "@lorahworld/common/Fishing";

export type FishingHintTone = "prompt" | "refusal" | "bite";

export interface IFishingHint {
  title: string;
  action: string;
  tone: FishingHintTone;
}

export interface IFishingHintInputs {
  /** The local player's line out: whether a fish is biting on it, or null with none out. */
  line: { biting: boolean } | null;
  /** Where a cast would land (or why not); null before there is a world. */
  aim: TFishingCastCheck | null;
  swimming: boolean;
  touch: boolean;
}

export function describeFishingHint({ line, aim, swimming, touch }: IFishingHintInputs): IFishingHint | null {
  const use: string = touch ? "Tap Use" : "Right click";
  if (line?.biting) {
    return { title: "A bite!", action: `${use} to reel it in!`, tone: "bite" };
  }
  if (line) {
    return { title: "Fishing", action: `${use} to reel in`, tone: "prompt" };
  }
  if (swimming) {
    return { title: "Fishing Rod", action: "Get out of the water to fish", tone: "refusal" };
  }
  if (!aim) {
    return null;
  }
  if (aim.ok) {
    return { title: "Fishing Rod", action: `${use} to cast`, tone: "prompt" };
  }
  return { title: "Fishing Rod", action: FISHING_CAST_REFUSAL_MESSAGES[aim.reason], tone: "refusal" };
}
