// mob-fleece.ts
//
// Woolly animals: a mob type with a `fleece` can be shorn with shears (the
// `shear` use action, `shearMob`), which pops its wool out beside it and
// leaves it shorn until the fleece grows back; one slain unshorn sheds
// some of its wool with its loot. The sheep is the only woolly animal so
// far — a goat's cashmere or a camel's hair would be one more `fleece`.
// The rules are `GameState/simulation/apply-shear-mob.ts`; the client draws
// a shorn mob from `mobStateUpdated`'s `shorn`.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { ServerMobState } from "./ServerMobState";
import { secondsToTicks } from "./combat-constants";

/** What a woolly animal gives, and how fast it grows it back. */
export interface IMobFleeceDefinition {
  /** The item its fleece is (wool). */
  readonly item_type_id: ItemTypeId;
  /** How much one shearing gives, an inclusive `[min, max]` rolled uniformly. */
  readonly shear_quantity: readonly [number, number];
  /**
   * How much it sheds when slain unshorn (beside its loot), an inclusive
   * `[min, max]` — less than shearing gives, so shears are worth making.
   */
  readonly slain_quantity: readonly [number, number];
  /** How long a shorn animal takes to grow its fleece back. */
  readonly regrow_seconds: number;
}

/**
 * How far from a player's feet (horizontally) a woolly animal can be
 * sheared — arm's length and a step, like talking to someone.
 */
export const SHEARING_REACH = 3 as const satisfies number;
/** How far above or below the player's feet it may stand. */
export const SHEARING_VERTICAL_REACH = 2.5 as const satisfies number;

/** Whether a mob at `mob_position` is within shearing reach of a player's feet. */
export function isWithinShearingReach(
  player_position: readonly [number, number, number],
  mob_position: readonly [number, number, number],
  reach: number = SHEARING_REACH,
): boolean {
  const dx: number = player_position[0] - mob_position[0];
  const dz: number = player_position[2] - mob_position[2];
  return (
    dx * dx + dz * dz <= reach * reach &&
    Math.abs(player_position[1] - mob_position[1]) <= SHEARING_VERTICAL_REACH
  );
}

/** Whether a mob is shorn at a tick: sheared, its fleece not yet grown back. */
export function isMobShorn(
  mob: Pick<ServerMobState, "shorn_until_tick">,
  server_tick: number,
): boolean {
  return mob.shorn_until_tick !== undefined && server_tick < mob.shorn_until_tick;
}

/** The tick a mob sheared at `server_tick` has its fleece back. */
export function fleeceRegrownTick(
  fleece: IMobFleeceDefinition,
  server_tick: number,
  tickrate: number,
): number {
  return server_tick + secondsToTicks(fleece.regrow_seconds, tickrate);
}
