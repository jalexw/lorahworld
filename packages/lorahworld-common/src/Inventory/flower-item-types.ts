// flower-item-types.ts
//
// The flower items: one per flower block type, each a bulk-stacking
// decoration that plants its flower on the block grid (and drops back when
// the flower is picked, see block-drops.ts). Their icons are the flower
// sprites themselves, rendered by the client's `scripts/render-item-icons.ts`.

import type { FlowerBlockType } from "@/Blocks/flower-block-types";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const FLOWER_ITEM_TYPE_IDS = [
  "flower",
  "rose",
  "tulip",
  "sunflower",
  "daisy",
  "bluebell",
] as const satisfies readonly ItemTypeId[];

export type FlowerItemTypeId = (typeof FLOWER_ITEM_TYPE_IDS)[number];

function flowerItem(
  item_type_id: FlowerItemTypeId,
  block_type: FlowerBlockType,
  display_name: string,
  description: string,
): ItemTypeDefinition {
  return {
    item_type_id,
    display_name,
    description,
    icon_path: `/items/${item_type_id}.png`,
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type },
  };
}

export const FLOWER_ITEM_TYPES: Record<FlowerItemTypeId, ItemTypeDefinition> = {
  flower: flowerItem(
    "flower",
    "FLOWER",
    "Wildflower",
    "A wildflower with its roots still attached. Plants as a flower you can walk right through.",
  ),
  rose: flowerItem(
    "rose",
    "ROSE",
    "Rose",
    "A red rose, thorns and all. Plants as a rose bush's worth of romance in a single cell.",
  ),
  tulip: flowerItem(
    "tulip",
    "TULIP",
    "Tulip",
    "A tulip bulb with its bloom still on. Plants as a tulip — pink, orange or purple depending on where it lands.",
  ),
  sunflower: flowerItem(
    "sunflower",
    "SUNFLOWER",
    "Sunflower",
    "A sunflower on a stout stalk. Plants as a tall golden bloom that brightens any field.",
  ),
  daisy: flowerItem(
    "daisy",
    "DAISY",
    "Daisies",
    "A handful of daisies, roots intact. Plants as a little cluster of white-and-yellow heads.",
  ),
  bluebell: flowerItem(
    "bluebell",
    "BLUEBELL",
    "Bluebell",
    "A bluebell dug from the forest floor. Plants as an arching stem of drooping blue bells.",
  ),
};
