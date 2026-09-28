// skill-experience.ts
//
// How trees earn experience. Archery (the only tree so far) is trained by
// wounding mobs with arrows: the projectile carries the tree it trains
// (`ServerProjectileState.skill_tree_id`) and the projectile simulation
// grants its owner the experience of each hit on a mob. Only mobs count,
// so two players cannot farm levels off each other.

import type { SkillTreeId } from "./SkillTreeId";
import {
  createEmptySkillTreeProgress,
  type PlayerSkills,
} from "./SkillTreeProgress";

/** Experience per point of damage dealt to a mob. */
export const SKILL_EXPERIENCE_PER_DAMAGE = 1 as const satisfies number;

/** A killing blow adds this fraction of the mob's maximum health on top. */
export const SKILL_EXPERIENCE_KILL_BONUS_FRACTION = 0.5 as const satisfies number;

export interface IMobHitExperienceOpts {
  /** Health the hit actually took off (never more than the mob had). */
  damage_dealt: number;
  killed: boolean;
  mob_max_health: number;
}

/** The experience one hit on a mob is worth. */
export function getMobHitExperience({
  damage_dealt,
  killed,
  mob_max_health,
}: IMobHitExperienceOpts): number {
  const hit: number = Math.max(0, damage_dealt) * SKILL_EXPERIENCE_PER_DAMAGE;
  const bonus: number = killed
    ? Math.max(0, mob_max_health) * SKILL_EXPERIENCE_KILL_BONUS_FRACTION
    : 0;
  return hit + bonus;
}

/** The skills with experience added to one tree (a new object). */
export function addSkillTreeExperience(
  skills: PlayerSkills,
  tree_id: SkillTreeId,
  amount: number,
): PlayerSkills {
  const progress = skills[tree_id] ?? createEmptySkillTreeProgress();
  return {
    ...skills,
    [tree_id]: {
      experience: progress.experience + Math.max(0, amount),
      ranks: { ...progress.ranks },
    },
  };
}
