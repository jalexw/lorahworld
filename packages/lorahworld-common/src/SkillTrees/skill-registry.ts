import type { SkillDefinition, SkillTreeDefinition } from "./SkillDefinition";
import { skillIds, type SkillId } from "./SkillId";
import { skillTreeIds, type SkillTreeId } from "./SkillTreeId";
import { ARCHERY_SKILL_TREE, ARCHERY_SKILLS } from "./trees/archery";

/** Every skill tree, keyed by its {@link SkillTreeId}. */
export const SKILL_TREES: Record<SkillTreeId, SkillTreeDefinition> = {
  archery: ARCHERY_SKILL_TREE,
};

/** Every skill of every tree, keyed by its {@link SkillId}. */
export const SKILLS: Record<SkillId, SkillDefinition> = {
  ...ARCHERY_SKILLS,
};

export function getSkillTreeDefinition(tree_id: SkillTreeId): SkillTreeDefinition {
  const definition = SKILL_TREES[tree_id];
  if (!definition) {
    throw new Error(`Unknown skill tree: '${String(tree_id)}'`);
  }
  return definition;
}

export function listSkillTreeDefinitions(): readonly SkillTreeDefinition[] {
  return skillTreeIds.map((tree_id) => getSkillTreeDefinition(tree_id));
}

export function getSkillDefinition(skill_id: SkillId): SkillDefinition {
  const definition = SKILLS[skill_id];
  if (!definition) {
    throw new Error(`Unknown skill: '${String(skill_id)}'`);
  }
  return definition;
}

/** A tree's skills, top row first and left to right within a row. */
export function listSkillsInTree(tree_id: SkillTreeId): readonly SkillDefinition[] {
  return skillIds
    .map((skill_id) => getSkillDefinition(skill_id))
    .filter((skill) => skill.tree_id === tree_id)
    .sort((a, b) => a.tier - b.tier || a.column - b.column);
}

/** How many rows a tree's skills fill. */
export function getSkillTreeTierCount(tree_id: SkillTreeId): number {
  return Math.max(0, ...listSkillsInTree(tree_id).map((skill) => skill.tier));
}

/**
 * The highest level a tree reaches: one level per rank there is to learn,
 * so a character who maxes the tree has exactly the points to learn it all.
 */
export function getSkillTreeMaxLevel(tree_id: SkillTreeId): number {
  return listSkillsInTree(tree_id).reduce(
    (total, skill) => total + skill.max_rank,
    0,
  );
}
