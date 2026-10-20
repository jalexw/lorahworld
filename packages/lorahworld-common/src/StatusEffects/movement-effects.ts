// movement-effects.ts
//
// A player's status effects as what they do to the player's movement
// (`physics/PlayerMovementEffects.ts`): haste quickens the movement force,
// featherfall strengthens the jump and eases the fall, water walking makes
// open water ground. Shared by the server's movement step and the client's
// prediction, which reads the player's effects off `playerStateUpdated`.

import {
  NEUTRAL_PLAYER_MOVEMENT_EFFECTS,
  type IPlayerMovementEffects,
} from "@/physics/PlayerMovementEffects";
import { getStatusEffectMagnitude, hasStatusEffect } from "./status-effect-instances";
import type { TStatusEffectReadings } from "./StatusEffectInstance";

/** How much of gravity a featherfallen player falls under. */
export const FEATHERFALL_FALL_GRAVITY_MULTIPLIER = 0.35 as const satisfies number;

/** What a player's effects (stored, or as a client receives them) do to their movement. */
export function resolvePlayerMovementEffects(
  effects: TStatusEffectReadings,
): IPlayerMovementEffects {
  if (!effects || effects.length === 0) {
    return { ...NEUTRAL_PLAYER_MOVEMENT_EFFECTS };
  }
  const featherfall: boolean = hasStatusEffect(effects, "featherfall");
  return {
    speed_multiplier: 1 + getStatusEffectMagnitude(effects, "haste"),
    jump_multiplier: 1 + getStatusEffectMagnitude(effects, "featherfall"),
    fall_gravity_multiplier: featherfall ? FEATHERFALL_FALL_GRAVITY_MULTIPLIER : 1,
    water_walking: hasStatusEffect(effects, "water_walking"),
  };
}
