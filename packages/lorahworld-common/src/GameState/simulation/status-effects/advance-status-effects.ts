// advance-status-effects.ts
//
// One tick of every status effect in the world: the ones that have worn
// off are dropped (from players and mobs alike), and a burning mob takes
// its burn's damage every `BURN_INTERVAL_SECONDS` — credited to whoever
// lit it, whose school it trains like any hit.

import { secondsToTicks } from "@/Combat/combat-constants";
import {
  findStatusEffect,
  getStatusEffectMagnitude,
  pruneExpiredStatusEffects,
} from "@/StatusEffects/status-effect-instances";
import { getMobHitExperience } from "@/SkillTrees/skill-experience";
import { damageMob } from "../apply-damage";
import { grantSkillExperience } from "../apply-skill-actions";
import type { ICombatSimulationOpts } from "../combat-simulation-opts";

/** How often a burn bites, in seconds (its magnitude is damage per second). */
export const BURN_INTERVAL_SECONDS = 0.5 as const satisfies number;

function pruneWorldStatusEffects(opts: ICombatSimulationOpts): void {
  const { state } = opts;
  const tick: number = state.server_tick;
  for (const playerState of Object.values(state.player_states)) {
    if (playerState.status_effects) {
      const pruned = pruneExpiredStatusEffects(playerState.status_effects, tick);
      if (pruned) {
        playerState.status_effects = pruned;
      } else {
        delete playerState.status_effects;
      }
    }
  }
  for (const mob of Object.values(state.mobs)) {
    if (mob.status_effects) {
      const pruned = pruneExpiredStatusEffects(mob.status_effects, tick);
      if (pruned) {
        mob.status_effects = pruned;
      } else {
        delete mob.status_effects;
      }
    }
  }
}

function burnMobs(opts: ICombatSimulationOpts): void {
  const { state, config } = opts;
  const interval: number = Math.max(1, secondsToTicks(BURN_INTERVAL_SECONDS, config.tickrate));
  if (state.server_tick % interval !== 0) {
    return;
  }
  for (const mob_id of Object.keys(state.mobs)) {
    const mob = state.mobs[mob_id];
    const burn = findStatusEffect(mob?.status_effects, "burning");
    if (!mob || !burn) {
      continue;
    }
    const damage: number =
      getStatusEffectMagnitude(mob.status_effects, "burning") * (interval / config.tickrate);
    const source = burn.source ?? { kind: "mob" as const, mob_id };
    const result = damageMob(opts, mob_id, damage, source);
    if (result && burn.skill_tree_id && source.kind === "player") {
      grantSkillExperience(
        opts,
        source.uid,
        burn.skill_tree_id,
        getMobHitExperience({
          damage_dealt: result.dealt,
          killed: result.killed,
          mob_max_health: result.max_health,
        }),
      );
    }
  }
}

/** Drop the effects that have worn off, then let burns bite. */
export function advanceStatusEffects(opts: ICombatSimulationOpts): void {
  pruneWorldStatusEffects(opts);
  burnMobs(opts);
}

export default advanceStatusEffects;
