import { skillModifierIds, type SkillModifierId } from "./SkillModifier";
import { skillTreeIds } from "./SkillTreeId";
import { getSkillRank, type PlayerSkills } from "./SkillTreeProgress";
import { listSkillsInTree } from "./skill-registry";

export type SkillModifierTotals = Record<SkillModifierId, number>;

/** Every modifier at zero: what a character with no skills has. */
export function createEmptySkillModifierTotals(): SkillModifierTotals {
  return Object.fromEntries(
    skillModifierIds.map((modifier_id) => [modifier_id, 0]),
  ) as SkillModifierTotals;
}

/**
 * What a character's learned skills add up to: per modifier, the sum over
 * every tree of `rank × per_rank`. The game code a modifier belongs to reads
 * its total (see `Archery/archery-modifiers.ts`).
 */
export function sumSkillModifiers(
  skills: PlayerSkills | null | undefined,
): SkillModifierTotals {
  const totals: SkillModifierTotals = createEmptySkillModifierTotals();
  if (!skills) {
    return totals;
  }
  for (const tree_id of skillTreeIds) {
    const progress = skills[tree_id];
    if (!progress) {
      continue;
    }
    for (const skill of listSkillsInTree(tree_id)) {
      const rank: number = Math.min(
        skill.max_rank,
        getSkillRank(progress, skill.skill_id),
      );
      if (rank > 0) {
        totals[skill.effect.modifier] += rank * skill.effect.per_rank;
      }
    }
  }
  return totals;
}
