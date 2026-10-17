// resting-cell.ts
//
// Where something set down on the terrain — a crop, a flower, a rift's
// arch — rests: the lattice cell y it stands in on a block column of a
// surface, wherever the ground there will take it.

import type { SurfaceTerrainDefinition } from "./Terrain";
import { heightfieldRestingCellY } from "./heightfield";

const HEIGHT_EPSILON = 1e-6;

/**
 * The lattice cell y something set down on block column (cell_x, cell_z)
 * of a surface rests in, or null where the ground will not take it: flat
 * ground at a whole-block height rests it in the cell just above; smooth
 * ground in the cell holding a dry, level column's lowest ground
 * (`heightfieldRestingCellY`); a ramp, flat ground between whole blocks, a
 * flat water tile or a column off the surface never do.
 */
export function terrainRestingCellY(
  terrain: SurfaceTerrainDefinition,
  cell_x: number,
  cell_z: number,
): number | null {
  if (terrain.geometry_type === "heightfield") {
    return heightfieldRestingCellY(terrain, cell_x, cell_z);
  }
  if (terrain.geometry_type !== "flat" || terrain.terrain_type === "OCEAN") {
    return null;
  }
  const [ox, height, oz] = terrain.origin;
  if (
    cell_x < ox ||
    cell_z < oz ||
    cell_x + 1 > ox + terrain.width ||
    cell_z + 1 > oz + terrain.length ||
    Math.abs(height - Math.round(height)) > HEIGHT_EPSILON
  ) {
    return null;
  }
  return Math.round(height);
}
