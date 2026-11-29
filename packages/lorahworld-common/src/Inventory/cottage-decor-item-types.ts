// cottage-decor-item-types.ts
//
// The items that place the cottagecore decorations (see
// `@/Blocks/cottage-decor-block-types.ts`) and the white picket fence:
// the pantry shelf, the crockery dresser, the patchwork quilt, the picnic
// blanket, candles, the picnic basket, the tea table and the rose trellis.
// Their icons are pixel-art recipes in the client's
// `game/world/textures/cottage-decor-sprites.ts` (the cubes as their own
// faces, the carpets as their tops, the rest hand-drawn), rendered by
// `scripts/render-item-icons.ts`; their recipes live in
// `@/Crafting/recipes/cottage-decor-recipes.ts`.

import type { BlockType } from "@/Blocks/BlockType";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const COTTAGE_DECOR_ITEM_TYPE_IDS = [
  "pantry_shelf",
  "crockery_dresser",
  "patchwork_quilt",
  "picnic_blanket",
  "candles",
  "picnic_basket",
  "tea_table",
  "rose_trellis",
  "white_picket_fence",
] as const satisfies readonly ItemTypeId[];

export type CottageDecorItemTypeId = (typeof COTTAGE_DECOR_ITEM_TYPE_IDS)[number];

/** An item that sets down one block. */
function decorItem(
  item_type_id: CottageDecorItemTypeId,
  display_name: string,
  description: string,
  block_type: BlockType,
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

export const COTTAGE_DECOR_ITEM_TYPES: Record<CottageDecorItemTypeId, ItemTypeDefinition> = {
  pantry_shelf: decorItem(
    "pantry_shelf",
    "Pantry Shelf",
    "Oak shelves of jam, honey and pickles in jars under gingham lids. Stock a cottage kitchen with it.",
    "PANTRY_SHELF",
  ),
  crockery_dresser: decorItem(
    "crockery_dresser",
    "Crockery Dresser",
    "A sage-painted dresser of plates and hanging teacups, blue-and-white and rose-sprigged.",
    "CROCKERY_DRESSER",
  ),
  patchwork_quilt: decorItem(
    "patchwork_quilt",
    "Patchwork Quilt",
    "Rose, sage, butter and sky squares of soft wool stitched round a heart. Lays flat on any floor.",
    "PATCHWORK_QUILT",
  ),
  picnic_blanket: decorItem(
    "picnic_blanket",
    "Picnic Blanket",
    "Red-and-white gingham for a picnic in the meadow. Lays flat on the grass.",
    "PICNIC_BLANKET",
  ),
  candles: decorItem(
    "candles",
    "Candles",
    "Three beeswax candles on a little brass dish. Set them down and they glow softly through the night.",
    "CANDLES",
  ),
  picnic_basket: decorItem(
    "picnic_basket",
    "Picnic Basket",
    "A lidded wicker hamper. Set it down and right click it to pack a few things away.",
    "PICNIC_BASKET",
  ),
  tea_table: decorItem(
    "tea_table",
    "Tea Table",
    "A round table under a lace cloth, set with a teapot, two cups and a plate of cakes.",
    "TEA_TABLE",
  ),
  rose_trellis: decorItem(
    "rose_trellis",
    "Rose Trellis",
    "A white lattice with a climbing rose on it. Set down facing you — against a wall, along a path.",
    "ROSE_TRELLIS",
  ),
  white_picket_fence: decorItem(
    "white_picket_fence",
    "White Picket Fence",
    "Pointed white pickets on rails that join the fence beside them. Round a cottage garden it goes.",
    "WHITE_PICKET_FENCE",
  ),
};
