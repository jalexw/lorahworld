// heightfield-column-mix.ts
//
// Where biomes meet, a heightfield tile can differ column by column from
// what it is as a whole: columns whose ground shows a neighbouring biome's
// surface (`surface_patches`), and columns whose water is frozen where the
// tile's is open, or open where it is frozen (`water.frozen_exceptions`) —
// floes off the edge of a frozen sea, leads into it. Each list is read
// through a mask built once per list, so the hot paths (physics sampling,
// mob spawning, the map's painting) cost an array read, and a tile with
// neither costs nothing more than before.

import {
  TERRAIN_TYPES,
  type HeightfieldSurfacePatch,
  type HeightfieldTerrainDefinition,
  type TerrainType,
} from "../Terrain";

type TColumnTile = Pick<HeightfieldTerrainDefinition, "width" | "length">;

/** Per column: 0 for the tile's own surface, else 1 + the patch's index in TERRAIN_TYPES. */
const surfaceMasks = new WeakMap<readonly HeightfieldSurfacePatch[], Uint8Array>();

/** Per column: 1 where the water is the other way from the tile's `frozen`. */
const frozenMasks = new WeakMap<readonly number[], Uint8Array>();

function surfaceMask(
  terrain: TColumnTile & Pick<HeightfieldTerrainDefinition, "surface_patches">,
): Uint8Array | null {
  const patches = terrain.surface_patches;
  if (!patches || patches.length === 0) {
    return null;
  }
  let mask = surfaceMasks.get(patches);
  if (!mask) {
    mask = new Uint8Array(terrain.width * terrain.length);
    for (const patch of patches) {
      const code = TERRAIN_TYPES.indexOf(patch.terrain_type) + 1;
      for (const cell of patch.cells) {
        if (cell < mask.length) {
          mask[cell] = code;
        }
      }
    }
    surfaceMasks.set(patches, mask);
  }
  return mask;
}

function frozenExceptionMask(
  terrain: TColumnTile & Pick<HeightfieldTerrainDefinition, "water">,
): Uint8Array | null {
  const exceptions = terrain.water?.frozen_exceptions;
  if (!exceptions || exceptions.length === 0) {
    return null;
  }
  let mask = frozenMasks.get(exceptions);
  if (!mask) {
    mask = new Uint8Array(terrain.width * terrain.length);
    for (const cell of exceptions) {
      if (cell < mask.length) {
        mask[cell] = 1;
      }
    }
    frozenMasks.set(exceptions, mask);
  }
  return mask;
}

/** The index of footprint column (i, j) in a tile's per-column lists. */
export function heightfieldColumnIndex(terrain: TColumnTile, i: number, j: number): number {
  return j * terrain.width + i;
}

/**
 * The surface block column (i, j) of the footprint is grown over with: a
 * patch's, or the tile's own. (What it shows also depends on the water and
 * the slope — see `heightfieldCellTerrainType`.)
 */
export function heightfieldCellSurface(
  terrain: HeightfieldTerrainDefinition,
  i: number,
  j: number,
): TerrainType {
  const mask = surfaceMask(terrain);
  const code = mask ? mask[heightfieldColumnIndex(terrain, i, j)]! : 0;
  return code === 0 ? terrain.terrain_type : TERRAIN_TYPES[code - 1]!;
}

/** Whether the tile's water is frozen over block column (i, j) of the footprint. */
export function heightfieldCellWaterFrozen(
  terrain: HeightfieldTerrainDefinition,
  i: number,
  j: number,
): boolean {
  const water = terrain.water;
  if (!water) {
    return false;
  }
  const mask = frozenExceptionMask(terrain);
  return mask && mask[heightfieldColumnIndex(terrain, i, j)] ? !water.frozen : water.frozen;
}

/** Whether any of the tile's water is open (unfrozen). */
export function heightfieldHasOpenWater(terrain: HeightfieldTerrainDefinition): boolean {
  const water = terrain.water;
  return !!water && (!water.frozen || frozenExceptionMask(terrain) !== null);
}

/** The footprint columns a coordinate `f` from the origin lies in, or on the edge of. */
function touchingColumns(f: number, size: number): [low: number, high: number] {
  const cell = Math.floor(f);
  const high = Math.min(Math.max(cell, 0), size - 1);
  const low = f === cell ? Math.min(Math.max(cell - 1, 0), size - 1) : high;
  return [low, high];
}

/**
 * Whether ice covers the tile's water at world (x, z): frozen over the
 * column the point lies in — or over any of them, on the edge between
 * columns, so the edge of a floe holds a body up just as the edge of a
 * frozen tile does where tiles meet (and a body's footprint, sampled at the
 * lattice lines, stands on every floe it overlaps).
 */
export function heightfieldWaterFrozenAt(
  terrain: HeightfieldTerrainDefinition,
  x: number,
  z: number,
): boolean {
  const water = terrain.water;
  if (!water) {
    return false;
  }
  const mask = frozenExceptionMask(terrain);
  if (!mask) {
    return water.frozen;
  }
  const [i0, i1] = touchingColumns(x - terrain.origin[0], terrain.width);
  const [j0, j1] = touchingColumns(z - terrain.origin[2], terrain.length);
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      if (mask[heightfieldColumnIndex(terrain, i, j)] ? !water.frozen : water.frozen) {
        return true;
      }
    }
  }
  return false;
}
