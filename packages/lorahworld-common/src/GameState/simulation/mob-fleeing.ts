import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import { getMobTypeDefinition } from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import { MOB_FLEE_SECONDS, secondsToTicks } from "@/Combat/combat-constants";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { yawTowards } from "./mob-movement";

/** Where a combat entity stands right now, or null once it has left the world. */
function locateCombatEntity(
  state: ILorahworldServerGameState,
  ref: TCombatEntityRef,
): readonly [number, number, number] | null {
  if (ref.kind === "player") {
    return state.player_positions[ref.uid]?.position ?? null;
  }
  return state.mobs[ref.mob_id]?.position ?? null;
}

/**
 * A passive mob (an animal) was just hurt: set it running from whoever did
 * it, starting (or restarting) its `MOB_FLEE_SECONDS` of flight. Hostile
 * mobs ignore this — they fight back on their own terms.
 */
export function startMobFleeing(
  state: ILorahworldServerGameState,
  mob: ServerMobState,
  source: TCombatEntityRef,
): void {
  if (getMobTypeDefinition(mob.mob_type_id).temperament !== "passive") {
    return;
  }
  const threat = locateCombatEntity(state, source) ?? mob.position;
  mob.fleeing = {
    from: source,
    from_position: [threat[0], threat[1], threat[2]],
    since_tick: state.server_tick,
  };
  delete mob.wander_idle;
}

/**
 * The heading a fleeing mob runs along this tick — straight away from
 * wherever its attacker now stands (or was last seen) — or null once it has
 * calmed down (`MOB_FLEE_SECONDS` after the latest hit), which clears the
 * flight so it goes back to wandering.
 */
export function getMobFleeHeading(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
): number | null {
  const { state, config } = opts;
  const fleeing = mob.fleeing;
  if (!fleeing) {
    return null;
  }
  const fleeTicks: number = secondsToTicks(MOB_FLEE_SECONDS, config.tickrate);
  if (state.server_tick - fleeing.since_tick >= fleeTicks) {
    delete mob.fleeing;
    return null;
  }
  const threat = locateCombatEntity(state, fleeing.from);
  if (threat) {
    fleeing.from_position = [threat[0], threat[1], threat[2]];
  }
  return yawTowards(fleeing.from_position, mob.position);
}
