// block-ground-lift.ts
//
// Plants and other ground cover sitting on smooth ground. A block lives in
// a lattice cell, but smooth terrain runs at any height through the cell a
// decoration rests in (the cell holding its column's lowest ground), so a
// tuft drawn on the cell's floor would be half buried. The decorations
// that lie on the ground are drawn lifted to the terrain's height at their
// cell's centre instead — only ever within their own cell, so a plant on a
// block (whose floor is above the terrain) stays put. Drawing only: the
// block's cell, collision and targeting are unchanged. Pure.

import {
  blockCellCenter,
  blockCellMinCorner,
  type BlockCellPosition,
  type BlockShape,
} from "@lorahworld/common/Blocks";
import type { TGroundHeightSampler } from "@lorahworld/common/TerrainGeometry";

/**
 * The shapes drawn hugging the ground: the plants, the farming shapes, the
 * carpet — and a bird's nest set down on the ground (one in a tree sits
 * high over the terrain, which never runs through its cell).
 */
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
]);

export function isGroundHuggingBlockShape(shape: BlockShape): boolean {
  return GROUND_HUGGING_BLOCK_SHAPES.has(shape);
}

/**
 * How far above its cell's floor a ground-hugging block is drawn: the
 * terrain's height over the floor at the cell's centre, where the terrain
 * runs through the cell; 0 elsewhere.
 */
export function blockGroundLift(
  cell: BlockCellPosition,
  sampleTerrainHeight: TGroundHeightSampler,
): number {
  const floor: number = blockCellMinCorner(cell[1]);
  const lift: number =
    sampleTerrainHeight(blockCellCenter(cell[0]), blockCellCenter(cell[2])) - floor;
  return lift > 0 && lift < 1 ? lift : 0;
}
