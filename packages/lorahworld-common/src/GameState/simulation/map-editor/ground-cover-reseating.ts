// ground-cover-reseating.ts
//
// The ground cover a stroke of the terrain brush moves with the ground:
// grass, flowers, bushes, crops on their soil, a carpet laid on the
// ground (see `isGroundCoverBlockType`). One resting in the cell that held
// its column's lowest ground before the stroke is moved to the cell that
// holds it after — or taken away where nothing can rest any more (a slope
// too steep, the water risen over it) or the new cell is taken. Blocks
// that stand rather than lie — a tree, a wall — stay where they are for
// the map editor to deal with. Pure apart from the recorder it moves them
// through.

import { createWorldBlock, type BlockCellPosition, type WorldBlockDefinition } from "@/Blocks/Block";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { isGroundCoverBlockType } from "@/Blocks/ground-cover";
import type { HeightfieldTerrainDefinition } from "@/Terrain/Terrain";
import {
  heightfieldCellGround,
  heightfieldLocalCell,
  heightfieldRestingCellY,
} from "@/Terrain/heightfield/heightfield-cells";
import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { MapEditRecorder } from "./map-edit-recorder";

const HEIGHT_EPSILON = 1e-6;

/** The tile whose footprint holds a block column, if any. */
function tileHolding(
  tiles: readonly HeightfieldTerrainDefinition[],
  x: number,
  z: number,
): { tile: HeightfieldTerrainDefinition; i: number; j: number } | null {
  for (const tile of tiles) {
    const local = heightfieldLocalCell(tile, x, z);
    if (local) {
      return { tile, i: local[0], j: local[1] };
    }
  }
  return null;
}

/** Every block column with a corner among the vertices that moved ("x,z" keys). */
function columnsTouched(moved: Iterable<string>): [x: number, z: number][] {
  const columns = new Map<string, [number, number]>();
  for (const key of moved) {
    const [vx, vz] = key.split(",").map(Number) as [number, number];
    for (const [x, z] of [
      [vx - 1, vz - 1],
      [vx, vz - 1],
      [vx - 1, vz],
      [vx, vz],
    ] as const) {
      columns.set(`${x},${z}`, [x, z]);
    }
  }
  return [...columns.values()];
}

/** The block moved to another cell, as it was (its stage, its facing). */
function movedTo(block: WorldBlockDefinition, cell: BlockCellPosition): WorldBlockDefinition {
  const { type: _type, block_type, position: _position, ...rest } = block;
  return createWorldBlock(block_type, cell, rest);
}

/**
 * Move the ground cover of every column the stroke reshaped; returns how
 * many blocks moved or went.
 */
export function reseatGroundCover(
  state: ILorahworldServerGameState,
  recorder: MapEditRecorder,
  before: readonly HeightfieldTerrainDefinition[],
  after: readonly HeightfieldTerrainDefinition[],
  moved: Iterable<string>,
): number {
  let reseated = 0;
  for (const [x, z] of columnsTouched(moved)) {
    const old = tileHolding(before, x, z);
    const now = tileHolding(after, x, z);
    if (!old || !now) {
      continue;
    }
    const old_y: number = Math.floor(heightfieldCellGround(old.tile, old.i, old.j).min + HEIGHT_EPSILON);
    const new_y: number | null = heightfieldRestingCellY(now.tile, x, z);
    if (new_y === old_y) {
      continue;
    }
    const cell: BlockCellPosition = [x, old_y, z];
    const block = getWorldBlock(state.blocks, cell);
    if (!block || !isGroundCoverBlockType(block.block_type)) {
      continue;
    }
    recorder.clear(cell);
    reseated++;
    if (new_y !== null && !getWorldBlock(state.blocks, [x, new_y, z])) {
      recorder.place(movedTo(block, [x, new_y, z]));
    }
  }
  return reseated;
}
