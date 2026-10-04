// castle-transform.ts
//
// From a castle's layout (tiles: columns west to east, rows north to south,
// its gate in the south wall) to the world's cells, turned on its site by
// whole quarter turns and moved to the site's footprint.

import { rotateBlockFacing, type BlockFacing } from "@/Blocks/block-facing";
import type { IStructureSite } from "../StructureType";

/** The size a layout `width` × `depth` takes up along x and z, turned `rotation` quarter turns. */
export function rotatedCastleSize(
  width: number,
  depth: number,
  rotation: number,
): [size_x: number, size_z: number] {
  return rotation % 2 === 0 ? [width, depth] : [depth, width];
}

/**
 * The world cell (x, z) a layout tile lands on: turned clockwise (seen from
 * above) `site.rotation` quarter turns, its footprint's north-west corner on
 * the site's.
 */
export function castleTileToCell(
  site: Pick<IStructureSite, "rotation" | "min_x" | "min_z">,
  width: number,
  depth: number,
  col: number,
  row: number,
): [x: number, z: number] {
  const turns: number = ((site.rotation % 4) + 4) % 4;
  let x: number;
  let z: number;
  switch (turns) {
    case 0:
      [x, z] = [col, row];
      break;
    case 1:
      [x, z] = [depth - 1 - row, col];
      break;
    case 2:
      [x, z] = [width - 1 - col, depth - 1 - row];
      break;
    default:
      [x, z] = [row, width - 1 - col];
      break;
  }
  return [site.min_x + x, site.min_z + z];
}

/** A facing in the layout (south = towards the gate), turned with the site. */
export function castleFacingToWorld(
  site: Pick<IStructureSite, "rotation">,
  facing: BlockFacing,
): BlockFacing {
  return rotateBlockFacing(facing, site.rotation);
}
