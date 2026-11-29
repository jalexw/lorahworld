// dye-item-types.ts
//
// The dyes as items: one pouch per entry of the dye registry (`@/Dyes` —
// its `item_type_id`), named and described by its dye. A dye has no use
// action: it is laid on a garment in the inventory menu (pick it up, then
// click the garment — carried or worn; `dyeItem`). Their icons are one
// pouch recipe filled with each dye's colour, in the client's
// `game/world/textures/wool-sprites.ts` (rendered by
// `scripts/render-item-icons.ts`).

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";
import { getDyeDefinition } from "@/Dyes/dye-registry";
import type { DyeId } from "@/Dyes/DyeId";

export const DYE_ITEM_TYPE_IDS = [
  "red_dye",
  "orange_dye",
  "yellow_dye",
  "green_dye",
  "blue_dye",
  "purple_dye",
  "pink_dye",
  "white_dye",
  "brown_dye",
  "black_dye",
] as const satisfies readonly ItemTypeId[];

export type DyeItemTypeId = (typeof DYE_ITEM_TYPE_IDS)[number];

/** A dye's pouch as an item type. */
export function createDyeItemType(dye_id: DyeId): ItemTypeDefinition {
  const dye = getDyeDefinition(dye_id);
  return {
    item_type_id: dye.item_type_id,
    display_name: dye.display_name,
    description: `${dye.description} Pick it up in your inventory and click a garment that takes a dye — carried or worn — to dye it.`,
    icon_path: `/items/${dye.item_type_id}.png`,
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
  };
}

export const DYE_ITEM_TYPES: Record<DyeItemTypeId, ItemTypeDefinition> = {
  red_dye: createDyeItemType("red"),
  orange_dye: createDyeItemType("orange"),
  yellow_dye: createDyeItemType("yellow"),
  green_dye: createDyeItemType("green"),
  blue_dye: createDyeItemType("blue"),
  purple_dye: createDyeItemType("purple"),
  pink_dye: createDyeItemType("pink"),
  white_dye: createDyeItemType("white"),
  brown_dye: createDyeItemType("brown"),
  black_dye: createDyeItemType("black"),
};

/** Whether an item is a dye. */
export function isDyeItemType(item_type_id: ItemTypeId): item_type_id is DyeItemTypeId {
  return (DYE_ITEM_TYPE_IDS as readonly ItemTypeId[]).includes(item_type_id);
}
