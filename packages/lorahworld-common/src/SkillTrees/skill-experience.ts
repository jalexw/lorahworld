// skill-experience.ts
//
// How trees earn experience — each tree by doing its thing:
//
// - **Wounding mobs** (archery, swordsmanship, axemanship, fire / water /
//   wind / earth magic): a projectile carries the tree it trains
//   (`ServerProjectileState.skill_tree_id`, stamped from the bow or the
//   spell) and a melee strike names its tree (`MeleeStrikeDefinition`);
//   each hit on a mob earns `getMobHitExperience`. Only mobs count, so two
//   players cannot farm levels off each other.
// - **Healing players** (life magic): every point of health a life spell
//   actually restores to a player, the caster included
//   (`getHealingExperience`) — healing a mob earns nothing.
// - **Enchanting players** (enchantment, and every school's buff spells):
//   every second of status effect a spell lays on a player, the caster
//   included (`getEnchantmentExperience`) — debuffs on mobs train through
//   the damage of the spell that lays them.
// - **Sprinting** (stamina): every second spent sprinting
//   (`getSprintExperience`), paid out in whole grants every
//   `SPRINT_EXPERIENCE_GRANT_SECONDS` so a sprint is not a stream of
//   `skillsUpdated` events.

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

/** Experience per point of health a life spell restores to a player. */
export const SKILL_EXPERIENCE_PER_HEALING = 1 as const satisfies number;

/** The experience one heal is worth (only what was actually restored). */
export function getHealingExperience(health_restored: number): number {
  return Math.max(0, health_restored) * SKILL_EXPERIENCE_PER_HEALING;
}

/** Experience per second of status effect a spell lays on a player. */
export const SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND = 0.5 as const satisfies number;

/** The experience laying buffs is worth (seconds of effect, summed over players). */
export function getEnchantmentExperience(seconds_laid: number): number {
  return Math.max(0, seconds_laid) * SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND;
}

/** Stamina experience per second spent sprinting. */
export const SPRINT_EXPERIENCE_PER_SECOND = 2 as const satisfies number;

/**
 * Sprinting is banked and paid out in grants of this many seconds' worth,
 * so a player is sent their progress every couple of seconds of running
 * rather than every tick.
 */
export const SPRINT_EXPERIENCE_GRANT_SECONDS = 2 as const satisfies number;

/** The experience a stretch of sprinting is worth. */
export function getSprintExperience(seconds: number): number {
  return Math.max(0, seconds) * SPRINT_EXPERIENCE_PER_SECOND;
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
