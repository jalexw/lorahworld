// map-dungeon-rifts.ts
//
// Finds the open dungeon rifts among the loaded blocks, for the minimap and
// the full-screen map to mark. A rift is the DUNGEON_PORTAL cells inside its
// arch (see @lorahworld/common/Dungeons' dungeon-gate.ts), all leading to the
// same world — every overworld rift to a dungeon of its own, a cleared
// dungeon's one way out back to where its adventurers came from — so the
// cells are grouped by destination into one marker at their middle,
// however big the rift is. The client holds the blocks of its loaded chunks
// only, which is exactly the ground the maps draw. Pure: the canvas does
// the drawing.

import {
  blockCellCenter,
  blockCellKey,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";

export interface IMapDungeonRift {
  /** The world the rift leads to — stable while it stays open. */
  key: string;
  /** World coordinates of the rift's middle, seen from above. */
  x: number;
  z: number;
}

interface IRiftCells {
  sum_x: number;
  sum_z: number;
  count: number;
}

/** Whether a block is a rift cell (what the maps mark). */
export function isDungeonRiftCell(block: WorldBlockDefinition): boolean {
  return block.block_type === "DUNGEON_PORTAL";
}

/** Every dungeon rift among the given blocks, one per rift. */
export function findMapDungeonRifts(
  blocks: Iterable<WorldBlockDefinition>,
): IMapDungeonRift[] {
  const rifts = new Map<string, IRiftCells>();
  for (const block of blocks) {
    if (!isDungeonRiftCell(block)) {
      continue;
    }
    const [x, , z] = block.position;
    // A rift cell always names its destination; one that somehow does not
    // is still a rift, marked on its own
    const key: string =
      block.portal_destination ?? `cell:${blockCellKey(...block.position)}`;
    const cells = rifts.get(key) ?? { sum_x: 0, sum_z: 0, count: 0 };
    cells.sum_x += blockCellCenter(x);
    cells.sum_z += blockCellCenter(z);
    cells.count += 1;
    rifts.set(key, cells);
  }
  return [...rifts].map(([key, cells]) => ({
    key,
    x: cells.sum_x / cells.count,
    z: cells.sum_z / cells.count,
  }));
}
