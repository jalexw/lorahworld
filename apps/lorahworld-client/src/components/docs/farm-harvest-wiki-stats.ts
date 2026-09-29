// farm-harvest-wiki-stats.ts
//
// What the wiki says about a farm block's harvest, from the farming
// registry and the skill tree registry: what it is called, what it yields,
// which skill modifier (and so which skills) scales each drop, the double
// harvest, the experience it earns, and what breaking the block leaves.

import {
  DOUBLE_HARVEST_MODIFIER,
  HARVEST_YIELD_MODIFIERS,
  MAX_DOUBLE_HARVEST_CHANCE,
  UNDOUBLED_HARVEST_YIELDS,
  getFarmBlockLastStage,
  getFarmBlockStageName,
  listFarmBlockDefinitions,
  type HarvestYieldKind,
  type IFarmBlockDefinition,
  type IFarmHarvestDrop,
} from "@lorahworld/common/Farming";
import {
  getSkillModifierDefinition,
  isPassiveSkill,
  listSkillTreeDefinitions,
  listSkillsInTree,
  type PassiveSkillDefinition,
  type SkillModifierId,
  type SkillTreeDefinition,
} from "@lorahworld/common/SkillTrees";
import {
  BLOCK_DROP_TABLES,
  getItemTypeDefinition,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import type { WikiStat } from "./wiki-stat-list";
import { describeItemDrop } from "./mob-loot-wiki-stats";
import { formatList, formatNumber, formatPercent } from "./stat-formatting";

// Which modifier scales each kind of harvested stack, and which kinds a
// double harvest leaves alone, are the harvest's own rules (the common
// package reads them when it rolls one); the wiki quotes the same tables.
export {
  DOUBLE_HARVEST_MODIFIER,
  HARVEST_YIELD_MODIFIERS,
  UNDOUBLED_HARVEST_YIELDS,
} from "@lorahworld/common/Farming";

/** The skill trees a harvest trains (those with `training: "harvesting"`). */
export function listHarvestTrainingTrees(): SkillTreeDefinition[] {
  return listSkillTreeDefinitions().filter((tree) => tree.training === "harvesting");
}

/** Every passive skill, of any tree, that adds to a modifier. */
export function listSkillsTuningModifier(modifier: SkillModifierId): PassiveSkillDefinition[] {
  return listSkillTreeDefinitions()
    .flatMap((tree) => listSkillsInTree(tree.tree_id))
    .filter(isPassiveSkill)
    .filter((skill) => skill.effect.modifier === modifier);
}

/** The modifiers a farm block's harvest drops are scaled by, each once. */
function listFarmYieldModifiers(definition: IFarmBlockDefinition): SkillModifierId[] {
  return [...new Set(definition.harvest.drops.map((drop) => HARVEST_YIELD_MODIFIERS[drop.yield]))];
}

/** The skills that tune a farm block's harvest: its drops' yields, then the double harvest. */
export function listFarmHarvestSkills(definition: IFarmBlockDefinition): PassiveSkillDefinition[] {
  return [...listFarmYieldModifiers(definition), DOUBLE_HARVEST_MODIFIER].flatMap(
    listSkillsTuningModifier,
  );
}

/** The harvest drops a double harvest doubles. */
export function listDoubledHarvestDrops(definition: IFarmBlockDefinition): IFarmHarvestDrop[] {
  return definition.harvest.drops.filter((drop) => !UNDOUBLED_HARVEST_YIELDS.includes(drop.yield));
}

function itemName(item_type_id: ItemTypeId): string {
  return getItemTypeDefinition(item_type_id).display_name;
}

/** "Wheat (1–2), Wheat Seeds (1–2, 75% chance)": a harvest's drops before skills. */
export function describeFarmHarvestDrops(definition: IFarmBlockDefinition): string {
  return definition.harvest.drops
    .map((drop) => describeItemDrop(itemName(drop.item_type_id), drop))
    .join(", ");
}

/** The farm blocks whose harvest can yield an item, with the entry. */
export function listFarmHarvestsDroppingItem(
  item_type_id: ItemTypeId,
): { definition: IFarmBlockDefinition; entry: IFarmHarvestDrop }[] {
  return listFarmBlockDefinitions().flatMap((definition) =>
    definition.harvest.drops
      .filter((entry) => entry.item_type_id === item_type_id)
      .map((entry) => ({ definition, entry })),
  );
}

/** An item's "Harvested from" row, or null when no harvest yields it. */
export function describeItemHarvestSources(item_type_id: ItemTypeId): WikiStat | null {
  const sources = listFarmHarvestsDroppingItem(item_type_id);
  if (sources.length === 0) {
    return null;
  }
  return {
    label: "Harvested from",
    value: sources
      .map(({ definition, entry }) => describeItemDrop(definition.display_name, entry))
      .join(", "),
    hint: "Right click the block at its last stage (or break it then); botany skills yield more",
  };
}

/** "Green Thumb and Seed Saver add to these", or that no skill tunes it yet. */
function describeSkillsDoing(skills: readonly PassiveSkillDefinition[], doing: string): string {
  return skills.length > 0
    ? `${formatList(skills.map((skill) => skill.display_name))} ${doing}`
    : "No skill tunes this yet";
}

/** What breaking the block drops by its own drop table, e.g. "Wheat Seeds". */
export function describeFarmBlockBreakDrops(definition: IFarmBlockDefinition): string {
  const table = BLOCK_DROP_TABLES[definition.block_type];
  return table.length > 0
    ? table.map((entry) => describeItemDrop(itemName(entry.item_type_id), entry)).join(", ")
    : "Nothing";
}

/** A farm block's harvest: the action, the yield and what scales it, the experience, a break. */
export function buildFarmHarvestWikiStats(definition: IFarmBlockDefinition): WikiStat[] {
  const { harvest } = definition;
  const last: string = getFarmBlockStageName(definition, getFarmBlockLastStage(definition));
  const reset: string = getFarmBlockStageName(definition, harvest.resets_to_stage);
  const doubleSkills = listSkillsTuningModifier(DOUBLE_HARVEST_MODIFIER);
  const soil: string | null = definition.soil_block
    ? getBlockTypeDefinition(definition.soil_block).display_name
    : null;
  return [
    {
      label: "Harvest",
      value: harvest.action_name,
      hint: `Right click it at its last stage (${last}) with anything in hand; it starts over at ${reset}`,
    },
    { label: "Yields", value: describeFarmHarvestDrops(definition), hint: "Per harvest, before skills" },
    {
      label: "Scaled by",
      value: harvest.drops
        .map((drop) => `${getSkillModifierDefinition(HARVEST_YIELD_MODIFIERS[drop.yield]).display_name} (${itemName(drop.item_type_id)})`)
        .join(", "),
      hint: `${describeSkillsDoing(
        listFarmYieldModifiers(definition).flatMap(listSkillsTuningModifier),
        "add to these",
      )}; a fraction left over is one more by chance`,
    },
    {
      label: "Double harvest",
      value: `Up to ${formatPercent(MAX_DOUBLE_HARVEST_CHANCE)} chance`,
      hint: describeSkillsDoing(
        doubleSkills,
        `give a chance for the ${formatList(listDoubledHarvestDrops(definition).map((drop) => itemName(drop.item_type_id)))} to come twice over`,
      ),
    },
    ...listHarvestTrainingTrees().map((tree) => ({
      label: `${tree.display_name} experience`,
      value: `${formatNumber(harvest.experience)} per harvest`,
      hint: "For whoever brings it in, by right click or by breaking it",
    })),
    {
      label: "Broken",
      value: describeFarmBlockBreakDrops(definition),
      hint: `At its last stage it yields the harvest too${soil ? `, and it leaves the ${soil} behind for the next sowing` : ""}`,
    },
  ];
}
