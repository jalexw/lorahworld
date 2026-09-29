import type { MobTypeDefinition } from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import {
  MOB_WANDER_CHANGE_MIN_SECONDS,
  MOB_WANDER_CHANGE_MAX_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { STRUCTURE_GUARD_LEASH_RADIUS } from "@/Structures/structure-constants";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { horizontalDistance, yawTowards } from "./mob-movement";

/** Where a mob wants to go this tick, and how fast. */
export interface IMobIntent {
  yaw: number | null;
  speed: number;
}

/**
 * Wander aimlessly, re-rolling the heading every few seconds — and, for a
 * type with a `wander_idle_chance`, sometimes standing still for the
 * stretch instead (an animal stopping to graze) — except that a
 * structure's guard that has strayed past its leash heads home instead.
 * `roll` is a random source in [0, 1), injectable for tests.
 */
export function wander(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
  definition: MobTypeDefinition,
  roll: () => number = Math.random,
): IMobIntent {
  const { config, state } = opts;
  const server_tick: number = state.server_tick;
  delete mob.target_uid;
  if (server_tick >= mob.next_wander_tick) {
    mob.wander_yaw = roll() * Math.PI * 2;
    if (roll() < definition.wander_idle_chance) {
      mob.wander_idle = true;
    } else {
      delete mob.wander_idle;
    }
    const wanderSeconds: number =
      MOB_WANDER_CHANGE_MIN_SECONDS +
      roll() * (MOB_WANDER_CHANGE_MAX_SECONDS - MOB_WANDER_CHANGE_MIN_SECONDS);
    mob.next_wander_tick =
      server_tick + secondsToTicks(wanderSeconds, config.tickrate);
  }
  if (
    mob.home_position &&
    horizontalDistance(mob.position, mob.home_position) > STRUCTURE_GUARD_LEASH_RADIUS
  ) {
    mob.wander_yaw = yawTowards(mob.position, mob.home_position);
    delete mob.wander_idle;
  }
  mob.facing_yaw = mob.wander_yaw;
  return {
    yaw: mob.wander_yaw,
    speed: mob.wander_idle ? 0 : definition.wander_speed,
  };
}
