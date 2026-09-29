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
  "poppy",
  "lavender",
  "dandelion",
  "cornflower",
  "orchid",
  "lily",
  "edelweiss",
  "nightshade",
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
  poppy: flowerItem(
    "poppy",
    "POPPY",
    "Poppy",
    "A scarlet poppy, roots and all. Plants as a papery red bloom with a dark heart.",
  ),
  lavender: flowerItem(
    "lavender",
    "LAVENDER",
    "Lavender",
    "A fragrant sprig of lavender. Plants as a clump of slender purple spikes.",
  ),
  dandelion: flowerItem(
    "dandelion",
    "DANDELION",
    "Dandelion",
    "A dandelion pulled up whole. Plants as a yellow bloom — or a white puffball, depending on where it lands.",
  ),
  cornflower: flowerItem(
    "cornflower",
    "CORNFLOWER",
    "Cornflower",
    "A cornflower from the edge of a field. Plants as a ragged head of vivid blue.",
  ),
  orchid: flowerItem(
    "orchid",
    "ORCHID",
    "Orchid",
    "A jungle orchid, lifted gently. Plants as an exotic bloom — pink, purple or white depending on where it lands.",
  ),
  lily: flowerItem(
    "lily",
    "LILY",
    "Lily",
    "A lily bulb with its trumpet still open. Plants as a white lily or a speckled orange tiger lily, depending on where it lands.",
  ),
  edelweiss: flowerItem(
    "edelweiss",
    "EDELWEISS",
    "Edelweiss",
    "A woolly edelweiss from the cold heights. Plants as a little white star of a flower.",
  ),
  nightshade: flowerItem(
    "nightshade",
    "NIGHTSHADE",
    "Nightshade",
    "A sprig of nightshade, berries and all. Plants as drooping violet bells. Not for eating.",
  ),
};
