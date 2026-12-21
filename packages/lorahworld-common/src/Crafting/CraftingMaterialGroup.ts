// CraftingMaterialGroup.ts
//
// Ingredients any of several items will do for: any log makes sticks, any
// red flower a healing draught (or red dye), any planks a bed's frame, any
// leaves a hedge, any common fish a grilled one. A recipe asking for a group takes whichever
// of its items the crafter carries, in any mix.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { FLOWER_ITEM_TYPE_IDS } from "@/Inventory/flower-item-types";
import { RAW_FISH_ITEM_TYPE_IDS } from "@/Inventory/fishing-item-types";

export const craftingMaterialGroupIds = [
  "logs",
  "kindling",
  "stone",
  "red_flowers",
  "blue_flowers",
  "flowers",
  "yellow_flowers",
  "purple_flowers",
  "white_flowers",
  "planks",
  "fibre",
  "raw_fish",
  "leaves",
] as const satisfies readonly string[];

export type CraftingMaterialGroupId = (typeof craftingMaterialGroupIds)[number];

export interface ICraftingMaterialGroup {
  readonly group_id: CraftingMaterialGroupId;
  /** How the dialog and the wiki name it: "Any log". */
  readonly display_name: string;
  readonly item_type_ids: readonly ItemTypeId[];
}

export const CRAFTING_MATERIAL_GROUPS: Record<CraftingMaterialGroupId, ICraftingMaterialGroup> = {
  logs: {
    group_id: "logs",
    display_name: "Any log",
    item_type_ids: [
      "wood_block",
      "birch_log",
      "pine_log",
      "acacia_log",
      "jungle_log",
      "cherry_log",
      "dead_log",
      "maple_log",
      "aspen_log",
    ],
  },
  kindling: {
    group_id: "kindling",
    display_name: "Kindling (tall grass, a dead bush or a fern)",
    item_type_ids: ["tall_grass", "dead_bush", "fern"],
  },
  stone: {
    group_id: "stone",
    display_name: "Any stone block",
    item_type_ids: ["stone_block", "cobblestone", "mossy_stone_block", "sandstone_block"],
  },
  red_flowers: {
    group_id: "red_flowers",
    display_name: "A red flower (a rose, poppy or tulip)",
    item_type_ids: ["rose", "poppy", "tulip"],
  },
  blue_flowers: {
    group_id: "blue_flowers",
    display_name: "A blue flower (a bluebell or cornflower)",
    item_type_ids: ["bluebell", "cornflower"],
  },
  flowers: {
    group_id: "flowers",
    display_name: "Any flower",
    item_type_ids: FLOWER_ITEM_TYPE_IDS,
  },
  yellow_flowers: {
    group_id: "yellow_flowers",
    display_name: "A yellow flower (a dandelion or sunflower)",
    item_type_ids: ["dandelion", "sunflower"],
  },
  purple_flowers: {
    group_id: "purple_flowers",
    display_name: "A purple flower (lavender or an orchid)",
    item_type_ids: ["lavender", "orchid"],
  },
  white_flowers: {
    group_id: "white_flowers",
    display_name: "A white flower (a daisy, lily or edelweiss)",
    item_type_ids: ["daisy", "lily", "edelweiss"],
  },
  planks: {
    group_id: "planks",
    display_name: "Any planks",
    item_type_ids: ["oak_planks", "cherry_planks", "birch_planks", "pine_planks"],
  },
  fibre: {
    group_id: "fibre",
    display_name: "Fibre to twist a line (tall grass or wool)",
    item_type_ids: ["tall_grass", "wool"],
  },
  raw_fish: {
    group_id: "raw_fish",
    display_name: "Any common fish (a perch, trout, bass or salmon)",
    item_type_ids: RAW_FISH_ITEM_TYPE_IDS,
  },
  leaves: {
    group_id: "leaves",
    display_name: "Any leaves",
    item_type_ids: [
      "leaves_block",
      "birch_leaves",
      "pine_leaves",
      "acacia_leaves",
      "jungle_leaves",
      "cherry_leaves",
      "maple_leaves",
      "aspen_leaves",
    ],
  },
};

export function getCraftingMaterialGroup(group_id: CraftingMaterialGroupId): ICraftingMaterialGroup {
  const group = CRAFTING_MATERIAL_GROUPS[group_id];
  if (!group) {
    throw new Error(`Unknown crafting material group: '${String(group_id)}'`);
  }
  return group;
}
