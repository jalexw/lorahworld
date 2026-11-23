// spell-mob-hit.ts
//
// One mob wounded by a spell that strikes without a projectile — a strike
// round a point, a breath, a lingering zone's pulse, a storm step: the
// damage lands from the caster, trains the spell's school by what it
// dealt, and a mob left standing takes the spell's debuffs.

import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import { getMobHitExperience } from "@/SkillTrees/skill-experience";
import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";
import { damageMob } from "./apply-damage";
import { grantSkillExperience } from "./apply-skill-actions";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { grantMobStatusEffects } from "./status-effects";

/** What a spell's hit carries, already scaled for its caster. */
export interface ISpellMobHit {
  caster_uid: string;
  /** The school it trains (and a burn it lays credits). */
  skill_tree_id: SkillTreeId;
  damage: number;
  /** Debuffs laid on the mob if it survives. */
  effects?: readonly IStatusEffectGrant[];
  /** Stretches the debuffs' durations (1 for grants already stretched). */
  duration_multiplier: number;
}

/**
 * Wound `mob_id` with a spell's hit. Returns whether it is still standing
 * (false once killed), or null for a mob already gone.
 */
export function strikeMobWithSpell(
  opts: ICombatSimulationOpts,
  mob_id: string,
  hit: ISpellMobHit,
): { survived: boolean } | null {
  const source: TCombatEntityRef = { kind: "player", uid: hit.caster_uid };
  const result = damageMob(opts, mob_id, hit.damage, source);
  if (!result) {
    return null;
  }
  grantSkillExperience(
    opts,
    hit.caster_uid,
    hit.skill_tree_id,
    getMobHitExperience({
      damage_dealt: result.dealt,
      killed: result.killed,
      mob_max_health: result.max_health,
    }),
  );
  if (!result.killed && hit.effects && hit.effects.length > 0) {
    grantMobStatusEffects(opts, mob_id, hit.effects, {
      source,
      duration_multiplier: hit.duration_multiplier,
      skill_tree_id: hit.skill_tree_id,
    });
  }
  return { survived: !result.killed };
}

export default strikeMobWithSpell;
