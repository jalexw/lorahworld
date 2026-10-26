// health-regen.ts
//
// The health regeneration effect food (and a healing potion, a healing
// spell over time) starts: an amount paid out evenly over a few seconds of
// ticks, and how a second serving stacks onto one still running.

import type { PlayerHealthRegen } from "../ServerPlayerState";
import { secondsToTicks } from "@/Combat/combat-constants";

/**
 * The regeneration effect one serving of food starts: its whole
 * `heal_amount` spread evenly over `heal_duration_seconds` of ticks.
 */
export function healthRegenForFood(
  food: { heal_amount: number; heal_duration_seconds: number },
  tickrate: number,
): PlayerHealthRegen {
  if (!Number.isFinite(food.heal_amount) || food.heal_amount <= 0) {
    throw new TypeError("Expected food to heal a positive amount!");
  }
  const ticks: number = secondsToTicks(food.heal_duration_seconds, tickrate);
  return { remaining: food.heal_amount, per_tick: food.heal_amount / ticks };
}

/**
 * Eating on top of an effect still running keeps every point of healing
 * owed: the new serving's amount is added to what remains, and the effect
 * continues at the faster of the two rates. So a second berry never wastes
 * the first, and never heals in a single gulp either.
 */
export function stackHealthRegen(
  current: PlayerHealthRegen | undefined,
  added: PlayerHealthRegen,
): PlayerHealthRegen {
  if (!current || current.remaining <= 0) {
    return { ...added };
  }
  return {
    remaining: current.remaining + added.remaining,
    per_tick: Math.max(current.per_tick, added.per_tick),
  };
}
