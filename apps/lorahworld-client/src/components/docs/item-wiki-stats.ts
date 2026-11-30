// item-wiki-stats.ts
//
// What the wiki says about an item type, derived entirely from the item
// registry: what using it does (its `use_action`, in
// `item-use-action-wiki-stats.ts` — a melee weapon's strike, a spell focus's
// spells through its form, a block item's block, a grimoire's spell), the
// light it gives off while held (`held-light-wiki-stats.ts`), the slots it
// holds abilities in, how it stacks and where it is found.

import { getSpellDefinition } from "@lorahworld/common/Combat";
import {
  getSkillTreeDefinition,
  listAbilitySkillsInTree,
} from "@lorahworld/common/SkillTrees";
import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import type { ItemTypeDefinition, ItemUseAction } from "@lorahworld/common/Inventory";
import { getFarmBlockDefinition } from "@lorahworld/common/Farming";
import type { WikiStat } from "./wiki-stat-list";
import { describeItemMobSources } from "./mob-loot-wiki-stats";
import { describeItemDye, describeItemFleeceSources } from "./shepherd-wiki-stats";
import { describeItemHarvestSources } from "./farm-harvest-wiki-stats";
import {
  describeBlockDropSource,
  describeMiningSpeed,
  listBlocksDroppingItem,
} from "./block-item-wiki-stats";
import { describeItemLootSources } from "./loot-wiki-stats";
import { buildItemUseActionWikiStats } from "./item-use-action-wiki-stats";
import { buildHeldLightWikiStats } from "./held-light-wiki-stats";
import { describeItemFishingSources } from "./fishing-wiki-stats";

export { buildItemUseActionWikiStats } from "./item-use-action-wiki-stats";
export {
  BLOCK_MATERIAL_LABELS,
  describeBlockDropSource,
  describeBlockHardness,
  describeMiningSpeed,
  listBlocksDroppingItem,
  listToolsForBlock,
} from "./block-item-wiki-stats";

/**
 * Short label for what using the item does — or, for an item that does
 * nothing on use but lights the dark while held (pass its `held_light`),
 * that it is a light source.
 */
export function describeItemUseAction(
  use_action: ItemUseAction | undefined,
  held_light?: ItemTypeDefinition["held_light"],
): string {
  if (!use_action) {
    return held_light ? "Light source" : "No use action";
  }
  switch (use_action.kind) {
    case "melee":
      return "Melee weapon";
    case "spell": {
      const primary: string = getSpellDefinition(use_action.spell_id).display_name;
      if (use_action.secondary_spell_id === undefined) {
        return `Casts ${primary}`;
      }
      return `Casts ${primary} / ${getSpellDefinition(use_action.secondary_spell_id).display_name}`;
    }
    case "place_block":
      return `Places ${getBlockTypeDefinition(use_action.block_type).display_name}`;
    case "consume":
      return "Food";
    case "equip":
      return "Wearable";
    case "bow":
      return "Bow";
    case "till":
      return "Tills soil";
    case "plant":
      return `Sows ${getFarmBlockDefinition(use_action.block_type)?.display_name ?? getBlockTypeDefinition(use_action.block_type).display_name}`;
    case "study":
      return "Grimoire";
    case "drink":
      return "Potion";
    case "shear":
      return "Shears";
    case "fish":
      return "Fishing rod";
  }
}

/**
 * Stats every item carries whatever it does: how it stacks, and where it is
 * found — the broken blocks that drop it, the mobs that carry it, the
 * harvests that yield it and the loot chests that hold it (players spawn
 * with empty pockets, so this is how an item is found in the first place).
 */
function buildInventoryWikiStats(definition: ItemTypeDefinition): WikiStat[] {
  const stats: WikiStat[] = [
    {
      label: "Stack size",
      value: String(definition.max_stack_size),
      hint:
        definition.max_stack_size > 1
          ? "How many fit in one inventory slot"
          : "Takes a whole inventory slot",
    },
  ];
  if (definition.mining_speed) {
    stats.push({
      label: "Mining speed",
      value: describeMiningSpeed(definition.mining_speed),
      hint: "How much faster than a bare hand it breaks blocks of these materials; hold left click on a block to mine it",
    });
  }
  const sources = listBlocksDroppingItem(definition.item_type_id);
  if (sources.length > 0) {
    stats.push({
      label: "Dropped by",
      value: sources
        .map(({ block, entry }) => describeBlockDropSource(block, entry))
        .join(", "),
      hint: "Break the block and the drop pops out; walk over it to pick it up",
    });
  }
  for (const source of [
    describeItemDye(definition.item_type_id),
    describeItemFleeceSources(definition.item_type_id),
    describeItemMobSources(definition.item_type_id),
    describeItemHarvestSources(definition.item_type_id),
    describeItemLootSources(definition.item_type_id),
  ]) {
    if (source) {
      stats.push(source);
    }
  }
  return stats;
}

/**
 * For a weapon that can be taught abilities: how many it holds and which
 * tree's, and the abilities that tree can teach it.
 */
export function buildItemAbilitySlotsWikiStats(definition: ItemTypeDefinition): WikiStat[] {
  const slots = definition.ability_slots;
  if (!slots) {
    return [];
  }
  const tree = getSkillTreeDefinition(slots.tree_id);
  return [
    {
      label: "Ability slots",
      value: `${slots.count} (${tree.display_name})`,
      hint: "Learned abilities of the tree bound to it in the inventory (I), beside its own; R switches between them",
    },
    {
      label: "Can be taught",
      value: listAbilitySkillsInTree(slots.tree_id)
        .map((skill) => describeSkillAbility(skill.ability).display_name)
        .join(", "),
      hint: `Learned in the ${tree.display_name} skill tree`,
    },
  ];
}

export function buildItemWikiStats(
  definition: ItemTypeDefinition,
): WikiStat[] {
  const fished: WikiStat | null = describeItemFishingSources(definition.item_type_id);
  return [
    ...buildItemUseActionWikiStats(definition),
    ...buildHeldLightWikiStats(definition),
    ...buildItemAbilitySlotsWikiStats(definition),
    ...buildInventoryWikiStats(definition),
    ...(fished ? [fished] : []),
  ];
}
