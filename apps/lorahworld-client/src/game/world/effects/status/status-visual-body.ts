// status-visual-body.ts
//
// The body a status effect is drawn round — how tall, and how wide round
// its middle — for a character (from their appearance's rig and height)
// and for a mob (from its hit radius and the height its health bar floats
// at).

import { getCharacterStandingHeight, type PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { IStatusVisualBody } from "./status-mote-motion";

/** A character's girth as a share of their height. */
const CHARACTER_GIRTH_PER_HEIGHT = 0.22;
/** A mob's health bar floats this far over the top of it. */
const MOB_HEALTH_BAR_CLEARANCE = 0.25;
const MIN_MOB_HEIGHT = 0.4;

export function getCharacterVisualBody(appearance: PlayerAppearanceDefinition): IStatusVisualBody {
  const height: number = getCharacterStandingHeight(appearance);
  return { height, radius: height * CHARACTER_GIRTH_PER_HEIGHT };
}

export function getMobVisualBody(hit_radius: number, health_bar_height: number): IStatusVisualBody {
  return {
    height: Math.max(MIN_MOB_HEIGHT, health_bar_height - MOB_HEALTH_BAR_CLEARANCE),
    radius: Math.max(0.2, hit_radius),
  };
}
