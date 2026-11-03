// cottage-item-types.ts
//
// The items that place the cottage blocks (see
// `@/Blocks/cottage-block-types.ts`): cherry and birch planks, the hay
// bale, the bookshelf, the woven rug and the flower pot — the lantern,
// which also lights the way while it is carried, is a light item
// (`light-item-types.ts`). Their icons are pixel-art recipes in the
// client's `game/world/textures/cottage-sprites.ts` (the cubes as their own
// faces), rendered by `scripts/render-item-icons.ts`; their recipes live in
// `@/Crafting/recipes/decor-recipes.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const COTTAGE_ITEM_TYPE_IDS = [
  "cherry_planks",
  "birch_planks",
  "hay_bale",
  "bookshelf",
  "woven_rug",
  "flower_pot",
] as const satisfies readonly ItemTypeId[];

export type CottageItemTypeId = (typeof COTTAGE_ITEM_TYPE_IDS)[number];

export const COTTAGE_ITEM_TYPES: Record<CottageItemTypeId, ItemTypeDefinition> = {
  cherry_planks: {
    item_type_id: "cherry_planks",
    display_name: "Cherry Planks",
    description:
      "Rosy boards sawn from a cherry log — four from each. Build a cottage as pink as the blossom it came from.",
    icon_path: "/items/cherry_planks.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "CHERRY_PLANKS" },
  },
  birch_planks: {
    item_type_id: "birch_planks",
    display_name: "Birch Planks",
    description:
      "Pale, creamy boards sawn from a birch log — four from each. Light and airy floors and walls.",
    icon_path: "/items/birch_planks.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BIRCH_PLANKS" },
  },
  hay_bale: {
    item_type_id: "hay_bale",
    display_name: "Hay Bale",
    description:
      "Wheat straw bundled tight and bound with twine. Stack a few by the barn and the farm looks lived in.",
    icon_path: "/items/hay_bale.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "HAY_BALE" },
  },
  bookshelf: {
    item_type_id: "bookshelf",
    display_name: "Bookshelf",
    description:
      "Oak shelves crammed with books in every colour. Line a wall with them for a reading nook.",
    icon_path: "/items/bookshelf.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BOOKSHELF" },
  },
  woven_rug: {
    item_type_id: "woven_rug",
    display_name: "Woven Rug",
    description:
      "A soft rug of woven straw dyed with flowers, rose and cream inside a sage border. Lays flat on any floor.",
    icon_path: "/items/woven_rug.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "WOVEN_RUG" },
  },
  flower_pot: {
    item_type_id: "flower_pot",
    display_name: "Flower Pot",
    description:
      "A terracotta pot with a cheerful bloom in it, fired over a campfire. Brightens a windowsill or a doorstep.",
    icon_path: "/items/flower_pot.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "FLOWER_POT" },
  },
};
