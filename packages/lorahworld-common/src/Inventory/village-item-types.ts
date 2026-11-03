// village-item-types.ts
//
// The items that place the village blocks (see
// `@/Blocks/village-block-types.ts`): pine planks, oak and thatch stairs,
// thatch, clay bricks, plaster, the timber frame, the glass window, the
// barrel, and the oak table and chair. Their icons are pixel-art recipes in
// the client's `game/world/textures/village-sprites.ts` (the cubes as their
// own faces, the stairs cut in profile from theirs), rendered by
// `scripts/render-item-icons.ts`; their recipes live in
// `@/Crafting/recipes/village-recipes.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const VILLAGE_ITEM_TYPE_IDS = [
  "pine_planks",
  "oak_stairs",
  "thatch",
  "thatch_stairs",
  "clay_bricks",
  "plaster",
  "timber_frame",
  "glass_window",
  "barrel",
  "oak_table",
  "oak_chair",
] as const satisfies readonly ItemTypeId[];

export type VillageItemTypeId = (typeof VILLAGE_ITEM_TYPE_IDS)[number];

export const VILLAGE_ITEM_TYPES: Record<VillageItemTypeId, ItemTypeDefinition> = {
  pine_planks: {
    item_type_id: "pine_planks",
    display_name: "Pine Planks",
    description:
      "Dark, resinous boards sawn from a pine log — four from each. A snug lodge or a tavern's long wall.",
    icon_path: "/items/pine_planks.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "PINE_PLANKS" },
  },
  oak_stairs: {
    item_type_id: "oak_stairs",
    display_name: "Oak Stairs",
    description:
      "A flight of oak boards for the stairs up to a loft or an upper floor, climbed without a jump. Set down facing you.",
    icon_path: "/items/oak_stairs.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "OAK_STAIRS" },
  },
  thatch: {
    item_type_id: "thatch",
    display_name: "Thatch",
    description:
      "Thick bundles of wheat straw tied for a roof. Lay it over a cottage and it wears a golden hat.",
    icon_path: "/items/thatch.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "THATCH" },
  },
  thatch_stairs: {
    item_type_id: "thatch_stairs",
    display_name: "Thatch Stairs",
    description:
      "Thatch laid in a step, to slope a roof from the eaves up to the ridge. Set down facing you.",
    icon_path: "/items/thatch_stairs.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "THATCH_STAIRS" },
  },
  clay_bricks: {
    item_type_id: "clay_bricks",
    display_name: "Clay Bricks",
    description:
      "Warm red bricks fired from earth and sand over a campfire. A townhouse's walls, a bakery's chimney.",
    icon_path: "/items/clay_bricks.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "CLAY_BRICKS" },
  },
  plaster: {
    item_type_id: "plaster",
    display_name: "Plaster",
    description:
      "Daub of earth, sand and straw, washed creamy white. Bright walls for a cottage or a farmhouse.",
    icon_path: "/items/plaster.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "PLASTER" },
  },
  timber_frame: {
    item_type_id: "timber_frame",
    display_name: "Timber Frame",
    description:
      "A plaster panel framed and braced in dark oak beams. Wall a house with them and it looks as old as the village.",
    icon_path: "/items/timber_frame.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "TIMBER_FRAME" },
  },
  glass_window: {
    item_type_id: "glass_window",
    display_name: "Glass Window",
    description:
      "Four panes of glass in an oak frame, to glaze a wall's opening — the light comes in, the rain stays out. Set down facing you.",
    icon_path: "/items/glass_window.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "GLASS_WINDOW" },
  },
  barrel: {
    item_type_id: "barrel",
    display_name: "Barrel",
    description:
      "An iron-hooped oak barrel. Set it down and right click it to store a row of things away, like a little chest.",
    icon_path: "/items/barrel.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BARREL" },
  },
  oak_table: {
    item_type_id: "oak_table",
    display_name: "Oak Table",
    description:
      "A sturdy oak table on four legs. Every kitchen, every tavern needs one.",
    icon_path: "/items/oak_table.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "OAK_TABLE" },
  },
  oak_chair: {
    item_type_id: "oak_chair",
    display_name: "Oak Chair",
    description:
      "A ladder-backed oak chair with a woven seat. Set down facing you — tuck it in at a table.",
    icon_path: "/items/oak_chair.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "OAK_CHAIR" },
  },
};
