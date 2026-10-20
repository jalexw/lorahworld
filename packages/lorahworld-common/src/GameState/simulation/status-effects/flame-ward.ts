// flame-ward.ts
//
// A flame ward at work: a mob that strikes its wearer in melee (a ranged
// mob's projectile does not count) takes the ward's damage from the wearer
// and is set alight — both credited to whoever laid the ward, training
// their school like any hit.

import { getMobHitExperience } from "@/SkillTrees/skill-experience";
import {
  FLAME_WARD_BURN,
  getFlameWardRetaliation,
} from "@/StatusEffects/combat-effects";
import { findStatusEffect } from "@/StatusEffects/status-effect-instances";
import { damageMob } from "../apply-damage";
import { grantSkillExperience } from "../apply-skill-actions";
import type { ICombatSimulationOpts } from "../combat-simulation-opts";
import { grantMobStatusEffects } from "./grant-status-effects";

/** Burn the mob that just struck `uid` in melee, if `uid` is warded. */
export function retaliateWithFlameWard(
  opts: ICombatSimulationOpts,
  uid: string,
  mob_id: string,
): void {
  const effects = opts.state.player_states[uid]?.status_effects;
  const ward = findStatusEffect(effects, "flame_ward");
  const damage: number = getFlameWardRetaliation(effects);
  if (!ward || !(damage > 0)) {
    return;
  }
  const source = ward.source ?? { kind: "player" as const, uid };
  const result = damageMob(opts, mob_id, damage, source);
  if (!result) {
    return;
  }
  if (ward.skill_tree_id && source.kind === "player") {
    grantSkillExperience(
      opts,
      source.uid,
      ward.skill_tree_id,
      getMobHitExperience({
        damage_dealt: result.dealt,
        killed: result.killed,
        mob_max_health: result.max_health,
      }),
    );
  }
  if (!result.killed) {
    grantMobStatusEffects(opts, mob_id, [FLAME_WARD_BURN], {
      source,
      duration_multiplier: 1,
      ...(ward.skill_tree_id ? { skill_tree_id: ward.skill_tree_id } : {}),
    });
  }
}
