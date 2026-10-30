// masonry-item-types.ts
//
// The items of the dressed stone, the chest, the oak planks and the oak
// fence: one per block — stone bricks, cobblestone, stone stairs, the
// stone battlement, the chest, the planks and the fence — each a building
// block that places its block on the grid and drops back when broken (see
// block-drops.ts; a broken chest also spills what it held). Quarried from
// the overworld's abandoned castles (see `@/Structures`), dressed from
// stone at a workbench, or — the planks — sawn from any log by hand, and
// the fence joined from planks and sticks at a workbench (see `@/Crafting`).
// Their icons are rendered from the blocks' own recipes by the client's
// `scripts/render-item-icons.ts`.

import type { BlockType } from "@/Blocks/BlockType";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const MASONRY_ITEM_TYPE_IDS = [
  "stone_bricks",
  "cobblestone",
  "stone_stairs",
  "stone_battlement",
  "chest",
  "oak_planks",
  "oak_fence",
] as const satisfies readonly ItemTypeId[];

export type MasonryItemTypeId = (typeof MASONRY_ITEM_TYPE_IDS)[number];

function masonryItem(
  item_type_id: MasonryItemTypeId,
  block_type: BlockType,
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

export const MASONRY_ITEM_TYPES: Record<MasonryItemTypeId, ItemTypeDefinition> = {
  stone_bricks: masonryItem(
    "stone_bricks",
    "STONE_BRICKS",
    "Stone Bricks",
    "Square-cut stone laid in courses — pried from a ruined castle's walls, ready to build your own.",
  ),
  cobblestone: masonryItem(
    "cobblestone",
    "COBBLESTONE",
    "Cobblestone",
    "Rounded fieldstones set in mortar. Rough and hard-wearing: paving, foundations, a path to your door.",
  ),
  stone_stairs: masonryItem(
    "stone_stairs",
    "STONE_STAIRS",
    "Stone Stairs",
    "A step of stone bricks. Places with its low tread towards you, so a row of them climbs away from where you stand.",
  ),
  stone_battlement: masonryItem(
    "stone_battlement",
    "STONE_BATTLEMENT",
    "Stone Battlement",
    "A merlon-crowned course of stone. Run a row along the top of a wall and it is a castle's.",
  ),
  chest: masonryItem(
    "chest",
    "CHEST",
    "Chest",
    "An iron-banded oak chest. Place it, then right click it to store things away — break it and everything inside spills out.",
  ),
  oak_planks: masonryItem(
    "oak_planks",
    "OAK_PLANKS",
    "Oak Planks",
    "Boards sawn from a log. Build a floor, raise walls on it, and it is a house.",
  ),
  oak_fence: masonryItem(
    "oak_fence",
    "OAK_FENCE",
    "Oak Fence",
    "A fence post whose rails reach out to the fence beside it. Set a line of them down and they join into one fence — round a field, a paddock, a garden.",
  ),
};
