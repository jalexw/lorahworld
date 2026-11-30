// skill-training-wiki-stats.ts
//
// How each skill tree is trained, for the wiki: the rate of its `training`
// source (damage to mobs, health restored, seconds sprinting, harvests,
// seconds of buff laid on players, potions brewed) quoted from the shared
// constants and registries, and the wiki page that tells more about it
// where there is one.

import {
  getSkillTreeDefinition,
  SKILL_EXPERIENCE_PER_DAMAGE,
  SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND,
  SKILL_EXPERIENCE_PER_HEALING,
  SPRINT_EXPERIENCE_PER_SECOND,
  SPRINT_EXPERIENCE_GRANT_SECONDS,
  type SkillTreeDefinition,
  type SkillTreeId,
  type SkillTreeTraining,
} from "@lorahworld/common/SkillTrees";
import { listFarmBlockDefinitions } from "@lorahworld/common/Farming";
import type { WikiStat } from "./wiki-stat-list";
import { formatNumber } from "./stat-formatting";
import { FARMING_WIKI_HREF } from "./farming-wiki-stats";
import { STATUS_EFFECTS_WIKI_HREF } from "./status-effect-wiki-stats";
import { CRAFTING_POTIONS_WIKI_ANCHOR, CRAFTING_WIKI_HREF } from "./crafting-wiki-stats";
import { describeBrewingExperience } from "./potion-wiki-stats";
import { FISHING_WIKI_HREF, describeFishingExperience } from "./fishing-wiki-stats";

/** The "Trained by" row: the rate of the tree's experience source. */
export function describeTraining(tree: SkillTreeDefinition): WikiStat {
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
    player_enchanting: {
      label: "Trained by",
      value: `${formatNumber(SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND)} per second of buff laid on a player`,
      hint: `${tree.experience_source} (Summed over every player a cast reaches, the caster included.)`,
    },
    brewing: {
      label: "Trained by",
      value: describeBrewingExperience(),
      hint: `${tree.experience_source} (An extra flask from a lucky brew earns nothing more.)`,
    },
    fishing: {
      label: "Trained by",
      value: describeFishingExperience(),
      hint: `${tree.experience_source} (A second fish on the line earns nothing more.)`,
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
  player_enchanting: { href: STATUS_EFFECTS_WIKI_HREF, label: "Status effects" },
  brewing: { href: `${CRAFTING_WIKI_HREF}#${CRAFTING_POTIONS_WIKI_ANCHOR}`, label: "Potions" },
  fishing: { href: FISHING_WIKI_HREF, label: "Fishing" },
};

/** The page a tree's training is explained on, or null. */
export function skillTreeTrainingWikiLink(
  tree_id: SkillTreeId,
): { href: string; label: string } | null {
  return SKILL_TREE_TRAINING_WIKI_LINKS[getSkillTreeDefinition(tree_id).training];
}
