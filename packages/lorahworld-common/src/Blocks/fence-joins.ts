// fence-joins.ts
//
// Which sides of a fence its rails run out of: towards every fence beside
// it, and into every wall (a solid cube) it meets — the rule the client
// draws a fence line's rails by. Worked out from the neighbours each time,
// never stored, so placing or breaking one fence rejoins the line round it.
// Pure.

import { getBlockTypeDefinition, type BlockType } from "./BlockType";
import { BLOCK_FACINGS, blockFacingStep, type BlockFacing } from "./block-facing";
import type { BlockCellPosition } from "./Block";
import { isFenceBlockType } from "./fence-block-types";

/**
 * Whether a fence's rails run on into the block beside it: another fence,
 * or a solid cube (a wall, a log, a stack of planks). Anything else — air,
 * plants, stairs, a chest — leaves that side of the post bare.
 */
export function doesFenceJoin(neighbour: BlockType | undefined): boolean {
  if (neighbour === undefined) {
    return false;
  }
  if (isFenceBlockType(neighbour)) {
    return true;
  }
  const { solid, shape } = getBlockTypeDefinition(neighbour);
  return solid && shape === "cube";
}

/** The sides of a fence in `cell` its rails run out of, given what stands in each cell. */
export function fenceJoinedSides(
  blockTypeAt: (x: number, y: number, z: number) => BlockType | undefined,
  cell: BlockCellPosition,
): BlockFacing[] {
  const [x, y, z] = cell;
  return BLOCK_FACINGS.filter((facing) => {
    const [dx, dz] = blockFacingStep(facing);
    return doesFenceJoin(blockTypeAt(x + dx, y, z + dz));
  });
}
