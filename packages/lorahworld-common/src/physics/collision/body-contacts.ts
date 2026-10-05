// body-contacts.ts
//
// The questions movement asks about a body at a spot in the world: what it
// stands on, whether it fits, and where a rising head meets a ceiling.
//
// The rules, shared by every question:
// - Terrain is ground wherever the footprint touches it. Terrain rising more
//   than a step above the feet is a wall (a cliff); a body that somehow ends
//   up below the terrain (a chunk streamed in under it) is lifted onto it.
// - A solid block whose top is within a step of the feet is ground too: the
//   body steps up onto it.
// - Any other solid block overlapping the body — from its footing to the
//   top of its head — is in the way.
// Blocks are measured by the parts of their cells they fill (`cell-boxes.ts`):
// a stair is ground half a block up over its tread, a whole block up over
// its step, so a body walks up a flight of them a half-block step at a time.

import { MAX_PLAYER_STEP_UP_HEIGHT } from "@/Terrain/TerrainGeometry";
import { blockCellKey, blockCellMinCorner } from "@/Blocks/Block";
import {
  cellBottomFrom,
  cellOverlapsSpan,
  cellTopWithinReach,
} from "./cell-boxes";
import type { IWorldCollision } from "./WorldCollision";
import type { ICollisionBox } from "./PlayerCollisionBody";
import {
  bodyFootprint,
  maxTerrainHeightUnderFootprint,
  someFootprintColumn,
  type IBodyFootprint,
} from "./body-footprint";

/** Slack on height comparisons, so float error never decides a contact. */
const HEIGHT_EPSILON = 1e-6;

/**
 * The block cells a body is already overlapping, which movement lets it
 * leave rather than trapping it (keys from `blockCellKey`).
 */
export type TOverlappedBlockCells = ReadonlySet<string>;

const NO_OVERLAPPED_CELLS: TOverlappedBlockCells = new Set<string>();

interface IFootprintGround {
  /** The highest terrain under the footprint. */
  terrain: number;
  /** What the body stands on: terrain or a block top within a step. */
  support: number;
}

function footprintGround(
  collision: IWorldCollision,
  footprint: IBodyFootprint,
  feet_y: number,
): IFootprintGround {
  const terrain: number = maxTerrainHeightUnderFootprint(collision, footprint);
  const reach: number = feet_y + MAX_PLAYER_STEP_UP_HEIGHT + HEIGHT_EPSILON;
  let support: number = terrain;
  someFootprintColumn(footprint, (cx, cz): boolean => {
    const cells = collision.solidBlockCellsInColumn(cx, cz);
    if (!cells) {
      return false;
    }
    // Cells are ascending: the first top within reach from above is the
    // highest block this column offers to stand on
    for (let i = cells.length - 1; i >= 0; i--) {
      const top: number | null = cellTopWithinReach(cells[i]!, cx, cz, footprint, reach);
      if (top !== null) {
        support = Math.max(support, top);
        break;
      }
    }
    return false;
  });
  return { terrain, support };
}

/**
 * The height a body with its feet at `feet_y` stands on at (x, z): the
 * highest terrain under its footprint or block top within a step of its
 * feet. Blocks higher than that are obstacles, never footing.
 */
export function bodySupportHeight(
  collision: IWorldCollision,
  x: number,
  z: number,
  feet_y: number,
  radius: number,
): number {
  return footprintGround(collision, bodyFootprint(x, z, radius), feet_y)
    .support;
}

/**
 * Visit the solid cells overlapping a body standing at (x, z) on `base`
 * (the higher of its feet and its footing). Stops early when `visit`
 * returns true.
 */
function someOverlappedCell(
  collision: IWorldCollision,
  footprint: IBodyFootprint,
  base: number,
  height: number,
  visit: (cx: number, cy: number, cz: number) => boolean,
): boolean {
  const bottom: number = base + HEIGHT_EPSILON;
  const top: number = base + height - HEIGHT_EPSILON;
  return someFootprintColumn(footprint, (cx, cz): boolean => {
    const cells = collision.solidBlockCellsInColumn(cx, cz);
    if (!cells) {
      return false;
    }
    for (const cell of cells) {
      if (blockCellMinCorner(cell.y) >= top) {
        break; // ascending: everything further up clears the head
      }
      if (
        cellOverlapsSpan(cell, cx, cz, footprint, bottom, top) &&
        visit(cx, cell.y, cz)
      ) {
        return true;
      }
    }
    return false;
  });
}

/**
 * Whether a body with its feet at `feet_y` would be in the way of
 * something at (x, z): terrain more than a step above its feet, or a solid
 * block (other than those in `overlapped`) anywhere in the space it would
 * fill once it has stepped onto its footing there.
 */
export function isBodyObstructed(
  collision: IWorldCollision,
  x: number,
  z: number,
  feet_y: number,
  body: ICollisionBox,
  overlapped: TOverlappedBlockCells = NO_OVERLAPPED_CELLS,
): boolean {
  const footprint: IBodyFootprint = bodyFootprint(x, z, body.radius);
  const ground: IFootprintGround = footprintGround(collision, footprint, feet_y);
  if (ground.terrain > feet_y + MAX_PLAYER_STEP_UP_HEIGHT + HEIGHT_EPSILON) {
    return true;
  }
  const base: number = Math.max(feet_y, ground.support);
  return someOverlappedCell(
    collision,
    footprint,
    base,
    body.height,
    (cx, cy, cz): boolean =>
      overlapped.size === 0 || !overlapped.has(blockCellKey(cx, cy, cz)),
  );
}

/**
 * The solid cells a body at (x, z) with its feet at `feet_y` already
 * overlaps — normally none. A block can end up inside a body when it
 * streams in late around a predicted player or is generated on top of one;
 * movement lets the body walk out of those cells instead of trapping it.
 */
export function overlappedBlockCells(
  collision: IWorldCollision,
  x: number,
  z: number,
  feet_y: number,
  body: ICollisionBox,
): TOverlappedBlockCells {
  const footprint: IBodyFootprint = bodyFootprint(x, z, body.radius);
  const ground: IFootprintGround = footprintGround(collision, footprint, feet_y);
  let cells: Set<string> | null = null;
  someOverlappedCell(
    collision,
    footprint,
    Math.max(feet_y, ground.support),
    body.height,
    (cx, cy, cz): boolean => {
      (cells ??= new Set<string>()).add(blockCellKey(cx, cy, cz));
      return false;
    },
  );
  return cells ?? NO_OVERLAPPED_CELLS;
}

/**
 * The lowest block bottom a head rising from `head_from` to `head_to` over
 * the footprint at (x, z) would hit, or null when the way up is clear.
 * Blocks the head is already inside are passed through, not bumped.
 */
export function bodyCeilingHeight(
  collision: IWorldCollision,
  x: number,
  z: number,
  head_from: number,
  head_to: number,
  radius: number,
): number | null {
  let ceiling: number | null = null;
  const footprint: IBodyFootprint = bodyFootprint(x, z, radius);
  someFootprintColumn(footprint, (cx, cz): boolean => {
    const cells = collision.solidBlockCellsInColumn(cx, cz);
    if (!cells) {
      return false;
    }
    for (const cell of cells) {
      const bottom: number | null = cellBottomFrom(
        cell,
        cx,
        cz,
        footprint,
        head_from - HEIGHT_EPSILON,
      );
      if (bottom === null) {
        continue;
      }
      if (bottom < head_to && (ceiling === null || bottom < ceiling)) {
        ceiling = bottom;
      }
      break; // ascending: the first cell above the head is the lowest
    }
    return false;
  });
  return ceiling;
}
