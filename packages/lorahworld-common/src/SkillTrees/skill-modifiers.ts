import { skillModifierIds, type SkillModifierId } from "./SkillModifier";
import { isPassiveSkill } from "./SkillDefinition";
import { skillTreeIds, type SkillTreeId } from "./SkillTreeId";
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
 * What a character's learned passive skills add up to: per modifier, the
 * sum of `rank × per_rank` — over every tree for the character-wide
 * modifiers (see `Archery/archery-modifiers.ts`), or over one tree when
 * `tree_id` is given, for the modifiers that tune only the discipline of
 * the tree granting them (every magic school has a "spell damage" skill;
 * `Combat/spell-modifiers.ts` reads the casting spell's own school). Ability
 * skills add nothing here: they are bound to weapons instead.
 */
export function sumSkillModifiers(
  skills: PlayerSkills | null | undefined,
  tree_id?: SkillTreeId,
): SkillModifierTotals {
  const totals: SkillModifierTotals = createEmptySkillModifierTotals();
  if (!skills) {
    return totals;
  }
  const trees: readonly SkillTreeId[] = tree_id ? [tree_id] : skillTreeIds;
  for (const id of trees) {
    const progress = skills[id];
    if (!progress) {
      continue;
    }
    for (const skill of listSkillsInTree(id)) {
      if (!isPassiveSkill(skill)) {
        continue;
      }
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
