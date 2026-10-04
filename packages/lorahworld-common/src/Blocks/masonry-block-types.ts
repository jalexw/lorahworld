// masonry-block-types.ts
//
// Dressed stone for building, grouped like the flowers: square-cut stone
// bricks, rough cobblestone, stone stairs and the crenellated battlement
// that tops a wall (the plain quarried STONE block lives in BlockType.ts).
// The abandoned castles scattered over the overworld are built of them (see
// `@/Structures`), and every one drops itself, so a ruin can be quarried
// for a castle of your own.
//
// The stairs and the battlement are solid however they are drawn: like
// every solid block they collide as their whole cell (a stair is climbed
// with a hop, like any block), their shapes are how they look. A stair is
// orientable — its low step faces whoever placed it (`block-facing.ts`).

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const MASONRY_BLOCK_TYPES = [
  "STONE_BRICKS",
  "COBBLESTONE",
  "STONE_STAIRS",
  "STONE_BATTLEMENT",
] as const satisfies readonly BlockType[];

export type MasonryBlockType = (typeof MASONRY_BLOCK_TYPES)[number];

export function isMasonryBlockType(value: unknown): value is MasonryBlockType {
  return (
    typeof value === "string" &&
    (MASONRY_BLOCK_TYPES as readonly string[]).includes(value)
  );
}

/**
 * Cut and set stone comes apart along its joints a little quicker than
 * living rock (STONE's 3 s by hand); a stair or a merlon, less of it,
 * quicker still.
 */
export const MASONRY_HARDNESS = 2.5 as const satisfies number;
export const SHAPED_MASONRY_HARDNESS = 2 as const satisfies number;

export const MASONRY_BLOCK_TYPE_DEFINITIONS: Record<MasonryBlockType, IBlockTypeDefinition> = {
  STONE_BRICKS: {
    block_type: "STONE_BRICKS",
    display_name: "Stone Bricks",
    description:
      "Square-cut grey stone laid in courses with pale mortar between — what castle walls are built of.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: MASONRY_HARDNESS,
  },
  COBBLESTONE: {
    block_type: "COBBLESTONE",
    display_name: "Cobblestone",
    description:
      "Rounded fieldstones packed in mortar: rough, hard-wearing, and the paving of every castle courtyard.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: MASONRY_HARDNESS,
  },
  STONE_STAIRS: {
    block_type: "STONE_STAIRS",
    display_name: "Stone Stairs",
    description:
      "A flight-step of stone bricks, a low tread before a high one. Placed facing you, so a run of them climbs away from where you stand.",
    shape: "stairs",
    solid: true,
    material: "stone",
    hardness: SHAPED_MASONRY_HARDNESS,
    orientable: true,
  },
  STONE_BATTLEMENT: {
    block_type: "STONE_BATTLEMENT",
    display_name: "Stone Battlement",
    description:
      "A course of stone bricks crowned with merlons and the gaps between them — set a row along a wall's top and it is a castle's.",
    shape: "battlement",
    solid: true,
    material: "stone",
    hardness: SHAPED_MASONRY_HARDNESS,
  },
};
