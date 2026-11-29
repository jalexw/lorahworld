// ground-cover.ts
//
// The blocks that lie on the ground rather than standing in their cell:
// the plants, the farming shapes, a carpet — and a bird's nest, a flower
// pot, a lantern, a table or a chair — or candles, a basket, a tea table or a trellis — or a suit of armour, a weapon rack or a bed — set down on the ground. On smooth ground the client draws them lifted to the
// terrain's height in their cell (`block-ground-lift.ts`), and when the map
// editor sculpts the ground under them they go with it (see `@/MapEditor`).

import type { BlockShape, BlockType } from "./BlockType";
import { getBlockTypeDefinition } from "./BlockType";

export const GROUND_HUGGING_BLOCK_SHAPES: ReadonlySet<BlockShape> = new Set<BlockShape>([
  "cross",
  "rock_pile",
  "bush",
  "berry_bush",
  "pumpkin",
  "tilled_soil",
  "crop",
  "carpet",
  "nest",
  "flower_pot",
  "lantern",
  "table",
  "chair",
  "candles",
  "basket",
  "tea_table",
  "trellis",
  "armor_stand",
  "weapon_rack",
  "bed",
]);

export function isGroundHuggingBlockShape(shape: BlockShape): boolean {
  return GROUND_HUGGING_BLOCK_SHAPES.has(shape);
}

/** Whether blocks of a type lie on the ground (by their shape). */
export function isGroundCoverBlockType(block_type: BlockType): boolean {
  return isGroundHuggingBlockShape(getBlockTypeDefinition(block_type).shape);
}
