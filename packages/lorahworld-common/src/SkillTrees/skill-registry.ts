import {
  isAbilitySkill,
  type AbilitySkillDefinition,
  type SkillDefinition,
  type SkillTreeDefinition,
} from "./SkillDefinition";
import { skillIds, type SkillId } from "./SkillId";
import {
  skillTreeIds,
  type SkillTreeCategoryId,
  type SkillTreeId,
} from "./SkillTreeId";
import { ARCHERY_SKILL_TREE, ARCHERY_SKILLS } from "./trees/archery";
import {
  SWORDSMANSHIP_SKILL_TREE,
  SWORDSMANSHIP_SKILLS,
} from "./trees/swordsmanship";
import { AXEMANSHIP_SKILL_TREE, AXEMANSHIP_SKILLS } from "./trees/axemanship";
import { FIRE_MAGIC_SKILL_TREE, FIRE_MAGIC_SKILLS } from "./trees/fire-magic";
import { WATER_MAGIC_SKILL_TREE, WATER_MAGIC_SKILLS } from "./trees/water-magic";
import { WIND_MAGIC_SKILL_TREE, WIND_MAGIC_SKILLS } from "./trees/wind-magic";
import { EARTH_MAGIC_SKILL_TREE, EARTH_MAGIC_SKILLS } from "./trees/earth-magic";
import { LIFE_MAGIC_SKILL_TREE, LIFE_MAGIC_SKILLS } from "./trees/life-magic";
import { ARCANE_MAGIC_SKILL_TREE, ARCANE_MAGIC_SKILLS } from "./trees/arcane-magic";
import { FROST_MAGIC_SKILL_TREE, FROST_MAGIC_SKILLS } from "./trees/frost-magic";
import { ENCHANTMENT_SKILL_TREE, ENCHANTMENT_SKILLS } from "./trees/enchantment";
import { STAMINA_SKILL_TREE, STAMINA_SKILLS } from "./trees/stamina";
import { BOTANY_SKILL_TREE, BOTANY_SKILLS } from "./trees/botany";
import { ALCHEMY_SKILL_TREE, ALCHEMY_SKILLS } from "./trees/alchemy";
import { FISHING_SKILL_TREE, FISHING_SKILLS } from "./trees/fishing";

/** Every skill tree, keyed by its {@link SkillTreeId}. */
export const SKILL_TREES: Record<SkillTreeId, SkillTreeDefinition> = {
  archery: ARCHERY_SKILL_TREE,
  swordsmanship: SWORDSMANSHIP_SKILL_TREE,
  axemanship: AXEMANSHIP_SKILL_TREE,
  fire_magic: FIRE_MAGIC_SKILL_TREE,
  water_magic: WATER_MAGIC_SKILL_TREE,
  wind_magic: WIND_MAGIC_SKILL_TREE,
  earth_magic: EARTH_MAGIC_SKILL_TREE,
  life_magic: LIFE_MAGIC_SKILL_TREE,
  arcane_magic: ARCANE_MAGIC_SKILL_TREE,
  frost_magic: FROST_MAGIC_SKILL_TREE,
  enchantment: ENCHANTMENT_SKILL_TREE,
  stamina: STAMINA_SKILL_TREE,
  botany: BOTANY_SKILL_TREE,
  alchemy: ALCHEMY_SKILL_TREE,
  fishing: FISHING_SKILL_TREE,
};

/** Every skill of every tree, keyed by its {@link SkillId}. */
export const SKILLS: Record<SkillId, SkillDefinition> = {
  ...ARCHERY_SKILLS,
  ...SWORDSMANSHIP_SKILLS,
  ...AXEMANSHIP_SKILLS,
  ...FIRE_MAGIC_SKILLS,
  ...WATER_MAGIC_SKILLS,
  ...WIND_MAGIC_SKILLS,
  ...EARTH_MAGIC_SKILLS,
  ...LIFE_MAGIC_SKILLS,
  ...ARCANE_MAGIC_SKILLS,
  ...FROST_MAGIC_SKILLS,
  ...ENCHANTMENT_SKILLS,
  ...STAMINA_SKILLS,
  ...BOTANY_SKILLS,
  ...ALCHEMY_SKILLS,
  ...FISHING_SKILLS,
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

/** The trees filed under one category, in registry order. */
export function listSkillTreesInCategory(
  category: SkillTreeCategoryId,
): readonly SkillTreeDefinition[] {
  return listSkillTreeDefinitions().filter((tree) => tree.category === category);
}

/** A tree's ability skills (the ones bound to its weapons), in tree order. */
export function listAbilitySkillsInTree(
  tree_id: SkillTreeId,
): readonly AbilitySkillDefinition[] {
  return listSkillsInTree(tree_id).filter(isAbilitySkill);
}
