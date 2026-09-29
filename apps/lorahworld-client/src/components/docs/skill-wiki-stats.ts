// skill-wiki-stats.ts
//
// What the wiki says about the skill trees and their skills, straight from
// the shared registry (`@lorahworld/common/SkillTrees`): how a tree levels
// and what trains it, and per skill its ranks, what each rank does (or, for
// an ability, what it teaches and which weapon holds it), what it waits on,
// and where it sits in the tree.

import {
  formatSkillModifierValue,
  getExperienceForSkillLevel,
  getSkillDefinition,
  getSkillModifierDefinition,
  getSkillTierPointRequirement,
  getSkillTreeDefinition,
  getSkillTreeMaxLevel,
  SKILL_EXPERIENCE_PER_DAMAGE,
  SKILL_EXPERIENCE_PER_HEALING,
  SKILL_TREE_LEVEL_EXPERIENCE_STEP,
  SPRINT_EXPERIENCE_PER_SECOND,
  SPRINT_EXPERIENCE_GRANT_SECONDS,
  type SkillDefinition,
  type SkillId,
  type SkillTreeDefinition,
  type SkillTreeId,
  type SkillTreeTraining,
} from "@lorahworld/common/SkillTrees";
import type { WikiStat } from "./wiki-stat-list";
import { formatNumber } from "./stat-formatting";
import {
  describeAbilityStats,
  listAbilityWeaponNames,
} from "@/game/abilities/ability-summary";
import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import { listFarmBlockDefinitions } from "@lorahworld/common/Farming";
import { FARMING_WIKI_HREF } from "./farming-wiki-stats";

/** Anchor id for a tree's section. */
export function skillTreeWikiAnchorId(tree_id: SkillTreeId): string {
  return `skill-tree-${tree_id}`;
}

/** Anchor id for a skill's entry. */
export function skillWikiAnchorId(skill_id: SkillId): string {
  return `skill-${skill_id}`;
}

/** The "Trained by" row: the rate of the tree's experience source. */
function describeTraining(tree: SkillTreeDefinition): WikiStat {
  const rates: Record<SkillTreeTraining, WikiStat> = {
    mob_damage: {
      label: "Trained by",
      value: `${formatNumber(SKILL_EXPERIENCE_PER_DAMAGE)} per point of damage`,
      // The tree's own sentence already tells of the kill bonus
      hint: tree.experience_source,
    },
    player_healing: {
      label: "Trained by",
      value: `${formatNumber(SKILL_EXPERIENCE_PER_HEALING)} per point healed`,
      hint: tree.experience_source,
    },
    sprinting: {
      label: "Trained by",
      value: `${formatNumber(SPRINT_EXPERIENCE_PER_SECOND)} per second sprinting`,
      hint: `${tree.experience_source} (Paid out every ${formatNumber(SPRINT_EXPERIENCE_GRANT_SECONDS)} seconds of running.)`,
    },
    harvesting: {
      label: "Trained by",
      value: describeHarvestExperience(),
      hint: `${tree.experience_source} (Breaking a ripe crop or a full hive harvests it too.)`,
    },
  };
  return rates[tree.training];
}

/** "8 per wheat harvest, 20 per bee hive harvest": each farm block's harvest experience. */
export function describeHarvestExperience(): string {
  return listFarmBlockDefinitions()
    .map(
      (definition) =>
        `${formatNumber(definition.harvest.experience)} per ${definition.display_name.toLowerCase()} harvest`,
    )
    .join(", ");
}

/**
 * The wiki page that tells how a tree's experience is earned, where one
 * does beyond the tree's own section (the farming page for harvesting).
 */
const SKILL_TREE_TRAINING_WIKI_LINKS: Readonly<
  Record<SkillTreeTraining, { href: string; label: string } | null>
> = {
  mob_damage: null,
  player_healing: null,
  sprinting: null,
  harvesting: { href: FARMING_WIKI_HREF, label: "Farming" },
};

/** The page a tree's training is explained on, or null. */
export function skillTreeTrainingWikiLink(
  tree_id: SkillTreeId,
): { href: string; label: string } | null {
  return SKILL_TREE_TRAINING_WIKI_LINKS[getSkillTreeDefinition(tree_id).training];
}

/** How a tree levels: its cap, the first levels' costs, how it is trained. */
export function describeSkillTreeLevels(tree_id: SkillTreeId): WikiStat[] {
  const maxLevel: number = getSkillTreeMaxLevel(tree_id);
  const tree = getSkillTreeDefinition(tree_id);
  return [
    {
      label: "Levels",
      value: String(maxLevel),
      hint: "One skill point per level: exactly enough to learn every rank of every skill",
    },
    {
      label: "Experience per level",
      value: `${SKILL_TREE_LEVEL_EXPERIENCE_STEP} more each level`,
      hint: `Level 1 at ${getExperienceForSkillLevel(1)}, level 2 at ${getExperienceForSkillLevel(2)}, level 5 at ${getExperienceForSkillLevel(5)}, level ${maxLevel} at ${getExperienceForSkillLevel(maxLevel)} experience in all`,
    },
    describeTraining(tree),
    {
      label: "Rows unlock at",
      value: tree.tier_point_requirements
        .map((points, index) => `row ${index + 1}: ${points}`)
        .join(", "),
      hint: "Points spent anywhere in the tree",
    },
  ];
}

/** What a skill does: a passive's modifier, or the ability it teaches and where it goes. */
function describeSkillEffectStats(skill: SkillDefinition): WikiStat[] {
  if (skill.kind === "ability") {
    return [
      {
        label: "Teaches",
        value: describeSkillAbility(skill.ability).display_name,
        hint: describeAbilityStats(skill.ability),
      },
      {
        label: "Bound to",
        value: listAbilityWeaponNames(skill.tree_id).join(", "),
        hint: "Once learned, bind it to the weapon in the inventory (I); R switches to it",
      },
    ];
  }
  const modifier = getSkillModifierDefinition(skill.effect.modifier);
  return [
    {
      label: modifier.display_name,
      value: `${formatSkillModifierValue(skill.effect.modifier, skill.effect.per_rank)} per rank`,
      hint: `${formatSkillModifierValue(skill.effect.modifier, skill.effect.per_rank * skill.max_rank)} at rank ${skill.max_rank}`,
    },
  ];
}

/** A skill's ranks, effect, requirements and place in its tree. */
export function buildSkillWikiStats(skill: SkillDefinition): WikiStat[] {
  const tree = getSkillTreeDefinition(skill.tree_id);
  const tierPoints: number = getSkillTierPointRequirement(skill);
  return [
    { label: "Ranks", value: String(skill.max_rank) },
    ...describeSkillEffectStats(skill),
    {
      label: "Row",
      value: String(skill.tier),
      hint:
        tierPoints > 0
          ? `Needs ${tierPoints} points spent in ${tree.display_name}`
          : "Open from the first level",
    },
    {
      label: "Requires",
      value:
        skill.requires.length > 0
          ? skill.requires
              .map(
                (requirement) =>
                  `${getSkillDefinition(requirement.skill_id).display_name} ${requirement.rank}`,
              )
              .join(", ")
          : "Nothing",
    },
  ];
}
