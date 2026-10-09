import type { MobTypeDefinition } from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import {
  MOB_WANDER_CHANGE_MIN_SECONDS,
  MOB_WANDER_CHANGE_MAX_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { homeHeading, mustHeadHome, wouldWanderOut } from "./mob-homing";

/** Where a mob wants to go this tick, and how fast. */
export interface IMobIntent {
  yaw: number | null;
  speed: number;
}

/**
 * Wander aimlessly, re-rolling the heading every few seconds — and, for a
 * type with a `wander_idle_chance`, sometimes standing still for the
 * stretch instead (an animal stopping to graze) — except that a mob with a
 * home (a structure's guard, a dungeon's monster) that has strayed past its
 * leash, or out of the area its dungeon keeps it to (a castle's walls),
 * heads home instead, round the walls; and never wanders out of that area
 * (see `mob-homing.ts`).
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
  if (mustHeadHome(state, mob)) {
    mob.wander_yaw = homeHeading(state, mob);
    delete mob.wander_idle;
  } else if (!mob.wander_idle && wouldWanderOut(state, mob, mob.wander_yaw)) {
    // Turn back in rather than step out of the walls
    mob.wander_yaw = homeHeading(state, mob);
  }
  mob.facing_yaw = mob.wander_yaw;
  return {
    yaw: mob.wander_yaw,
    speed: mob.wander_idle ? 0 : definition.wander_speed,
  };
}
