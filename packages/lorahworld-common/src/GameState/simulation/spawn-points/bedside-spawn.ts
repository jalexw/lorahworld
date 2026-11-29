// bedside-spawn.ts
//
// Where a player wakes by their bed: on the floor beside it — at its foot
// first (the side it faces), then either side, then at its head — in the
// first of those spots their body fits standing no more than a step above
// the ground the bed itself stands on (no wall, no hillside in the way);
// on the bed itself when none does. Measured from the ground under the
// bed, not its cell's floor: on smooth ground a bed rests in the cell its
// ground height rounds down into, anywhere up to a block above the floor.
// Pure over the world collision.

import { blockFacingStep, type BlockFacing } from "@/Blocks/block-facing";
import type { BlockCellPosition } from "@/Blocks/Block";
import { MAX_PLAYER_STEP_UP_HEIGHT } from "@/Terrain/TerrainGeometry";
import { bodyClearHeight, type IPlayerCollisionBody, type IWorldCollision } from "@/physics/collision";

/** The cells beside a bed to try, in order: foot, right, left, head. */
export function bedsideCells(cell: BlockCellPosition, facing: BlockFacing): BlockCellPosition[] {
  const [dx, dz] = blockFacingStep(facing);
  const [x, y, z] = cell;
  // Right and left of a bed seen from its foot (a quarter turn each way)
  return [
    [x + dx, y, z + dz],
    [x - dz, y, z + dx],
    [x + dz, y, z - dx],
    [x - dx, y, z - dz],
  ];
}

/**
 * The spot (feet, at a cell's centre) a player wakes at beside the bed in
 * `cell`. The spawn stands the body clear of blocks there itself.
 */
export function findBedsideSpawnPosition(
  collision: IWorldCollision,
  cell: BlockCellPosition,
  facing: BlockFacing,
  body: IPlayerCollisionBody,
): [number, number, number] {
  const floor: number = cell[1];
  // Where someone standing on the bed's own ground would stand
  const base: number = bodyClearHeight(collision, cell[0] + 0.5, cell[2] + 0.5, floor, body);
  for (const [cx, , cz] of bedsideCells(cell, facing)) {
    const x: number = cx + 0.5;
    const z: number = cz + 0.5;
    const standing: number = bodyClearHeight(collision, x, z, floor, body);
    if (standing - base <= MAX_PLAYER_STEP_UP_HEIGHT) {
      return [x, floor, z];
    }
  }
  return [cell[0] + 0.5, floor, cell[2] + 0.5];
}
