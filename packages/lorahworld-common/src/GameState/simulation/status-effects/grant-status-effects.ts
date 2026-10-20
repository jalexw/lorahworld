// grant-status-effects.ts
//
// Laying a spell's status effects on players and mobs in the live game
// state: each grant's duration (stretched by the caster's skills) becomes
// the tick it wears off, and an effect already on is refreshed rather than
// doubled (`applyStatusEffect`). A grant for the other kind of target — a
// buff reaching a mob, a debuff reaching a player — is ignored.

import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import { secondsToTicks } from "@/Combat/combat-constants";
import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";
import { getStatusEffectDefinition } from "@/StatusEffects/status-effect-registry";
import { applyStatusEffect } from "@/StatusEffects/status-effect-instances";
import type { StatusEffectInstance, StatusEffectList } from "@/StatusEffects/StatusEffectInstance";
import type { ICombatSimulationOpts } from "../combat-simulation-opts";

/** Who laid the effects and how long they last for them. */
export interface IStatusEffectCaster {
  source: TCombatEntityRef;
  /** Stretches every grant's duration (the school's duration skills). */
  duration_multiplier: number;
  /** The tree a damaging effect (a burn) trains for its source. */
  skill_tree_id?: SkillTreeId;
}

type TStatusSimulationOpts = Pick<ICombatSimulationOpts, "state" | "config">;

function layEffects(
  opts: TStatusSimulationOpts,
  list: StatusEffectList,
  grants: readonly IStatusEffectGrant[],
  target: "player" | "mob",
  caster: IStatusEffectCaster,
): { list: StatusEffectInstance[] | undefined; seconds: number } {
  let next: StatusEffectInstance[] | undefined = list ? [...list] : undefined;
  let seconds = 0;
  for (const grant of grants) {
    if (getStatusEffectDefinition(grant.effect_id).target !== target) {
      continue;
    }
    const duration: number = grant.duration_seconds * Math.max(0, caster.duration_multiplier);
    const ticks: number = secondsToTicks(duration, opts.config.tickrate);
    if (!(ticks > 0)) {
      continue;
    }
    next = applyStatusEffect(next, {
      effect_id: grant.effect_id,
      expires_tick: opts.state.server_tick + ticks,
      ...(grant.magnitude !== undefined ? { magnitude: grant.magnitude } : {}),
      source: caster.source,
      ...(caster.skill_tree_id ? { skill_tree_id: caster.skill_tree_id } : {}),
    });
    seconds += duration;
  }
  return { list: next, seconds };
}

/**
 * Lay buffs on a living player. Returns the seconds of effect laid (summed
 * over the grants), which is what weaving them trains; 0 when the player
 * is gone or dead.
 */
export function grantPlayerStatusEffects(
  opts: TStatusSimulationOpts,
  uid: string,
  grants: readonly IStatusEffectGrant[],
  caster: IStatusEffectCaster,
): number {
  const playerState = opts.state.player_states[uid];
  if (!playerState || playerState.health <= 0) {
    return 0;
  }
  const { list, seconds } = layEffects(opts, playerState.status_effects, grants, "player", caster);
  if (list) {
    playerState.status_effects = list;
  }
  return seconds;
}

/** Lay debuffs on a mob (nothing for a mob already gone). */
export function grantMobStatusEffects(
  opts: TStatusSimulationOpts,
  mob_id: string,
  grants: readonly IStatusEffectGrant[],
  caster: IStatusEffectCaster,
): void {
  const mob = opts.state.mobs[mob_id];
  if (!mob) {
    return;
  }
  const { list } = layEffects(opts, mob.status_effects, grants, "mob", caster);
  if (list) {
    mob.status_effects = list;
  }
}
