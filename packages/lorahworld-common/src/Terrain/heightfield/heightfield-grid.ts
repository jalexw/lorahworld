// heightfield-grid.ts
//
// The vertex grid of a heightfield tile (see `createHeightfieldTerrainDefinitionSchema`)
// and the ground it describes: one height per lattice vertex, bilinear in
// between. Vertices sit on the block lattice, so within any block column
// the ground is a single bilinear patch — linear along each axis — and its
// highest point over any axis-aligned rectangle inside that column is at
// one of the rectangle's corners. That is what keeps sampling a body's
// footprint at the lattice lines and its own corners exact
// (`physics/collision/body-footprint.ts`), just as for flat tiles and ramps.

import type { HeightfieldTerrainDefinition } from "../Terrain";

/** Distance between neighbouring vertices: one block, so they sit on the lattice. */
export const HEIGHTFIELD_VERTEX_SPACING = 1 as const satisfies number;

/** How many vertices the stored grid reaches beyond the footprint on each side. */
export const HEIGHTFIELD_APRON = 1 as const satisfies number;

/** Heights are stored to this many decimal places (keeps payloads small). */
export const HEIGHTFIELD_HEIGHT_DECIMALS = 2 as const satisfies number;

type THeightfieldGrid = Pick<
  HeightfieldTerrainDefinition,
  "width" | "length" | "heights"
>;

/** Vertices per stored row (along x), apron included. */
export function heightfieldGridStride(width: number): number {
  return width + 1 + HEIGHTFIELD_APRON * 2;
}

/** How many heights a tile of the given footprint stores, apron included. */
export function heightfieldGridSize(width: number, length: number): number {
  return heightfieldGridStride(width) * (length + 1 + HEIGHTFIELD_APRON * 2);
}

/** Whether the tile's heights fill its grid exactly. */
export function hasHeightfieldGrid(terrain: THeightfieldGrid): boolean {
  return terrain.heights.length === heightfieldGridSize(terrain.width, terrain.length);
}

/**
 * The height at vertex (i, j), counted from the footprint's minimum
 * corner: 0..width along x and 0..length along z are the footprint's own
 * vertices, -1 and width + 1 (length + 1) the apron.
 */
export function heightfieldVertexHeight(
  terrain: THeightfieldGrid,
  i: number,
  j: number,
): number {
  const stride = heightfieldGridStride(terrain.width);
  return terrain.heights[(j + HEIGHTFIELD_APRON) * stride + i + HEIGHTFIELD_APRON]!;
}

/** The ground heights at the four corners of the footprint's block column (i, j). */
export interface IHeightfieldCellCorners {
  /** At (i, j) */
  north_west: number;
  /** At (i + 1, j) */
  north_east: number;
  /** At (i, j + 1) */
  south_west: number;
  /** At (i + 1, j + 1) */
  south_east: number;
}

export function heightfieldCellCorners(
  terrain: THeightfieldGrid,
  i: number,
  j: number,
): IHeightfieldCellCorners {
  return {
    north_west: heightfieldVertexHeight(terrain, i, j),
    north_east: heightfieldVertexHeight(terrain, i + 1, j),
    south_west: heightfieldVertexHeight(terrain, i, j + 1),
    south_east: heightfieldVertexHeight(terrain, i + 1, j + 1),
  };
}

/**
 * The ground height of a tile at world (x, z): bilinear between the four
 * vertices around it. Null outside the footprint (its edges included in
 * it, so neighbouring tiles agree along their shared border) or when the
 * tile's grid is malformed.
 */
export function heightfieldGroundHeightAt(
  terrain: HeightfieldTerrainDefinition,
  x: number,
  z: number,
): number | null {
  const [ox, , oz] = terrain.origin;
  const fx = x - ox;
  const fz = z - oz;
  if (
    !(fx >= 0 && fx <= terrain.width && fz >= 0 && fz <= terrain.length) ||
    !hasHeightfieldGrid(terrain)
  ) {
    return null;
  }
  const i = Math.min(Math.floor(fx), terrain.width - 1);
  const j = Math.min(Math.floor(fz), terrain.length - 1);
  const tx = fx - i;
  const tz = fz - j;
  const stride = heightfieldGridStride(terrain.width);
  const index = (j + HEIGHTFIELD_APRON) * stride + i + HEIGHTFIELD_APRON;
  const heights = terrain.heights;
  const h00 = heights[index]!;
  const h10 = heights[index + 1]!;
  const h01 = heights[index + stride]!;
  const h11 = heights[index + stride + 1]!;
  const north = h00 + (h10 - h00) * tx;
  const south = h01 + (h11 - h01) * tx;
  return north + (south - north) * tz;
}

/** A height rounded to what the tile stores. */
export function roundHeightfieldHeight(height: number): number {
  const scale = 10 ** HEIGHTFIELD_HEIGHT_DECIMALS;
  // + 0 folds a negative zero away
  return Math.round(height * scale) / scale + 0;
}

/**
 * The stored grid of a tile at (origin_x, origin_z) of the given size:
 * `heightAt` read at every vertex, apron included, rounded.
 */
export function sampleHeightfieldGrid(
  origin_x: number,
  origin_z: number,
  width: number,
  length: number,
  heightAt: (x: number, z: number) => number,
): number[] {
  const heights: number[] = [];
  for (let j = -HEIGHTFIELD_APRON; j <= length + HEIGHTFIELD_APRON; j++) {
    for (let i = -HEIGHTFIELD_APRON; i <= width + HEIGHTFIELD_APRON; i++) {
      heights.push(roundHeightfieldHeight(heightAt(origin_x + i, origin_z + j)));
    }
  }
  return heights;
}

/** The lowest height among the footprint's own vertices (the apron excluded). */
export function heightfieldMinHeight(terrain: THeightfieldGrid): number {
  let lowest = Number.POSITIVE_INFINITY;
  for (let j = 0; j <= terrain.length; j++) {
    for (let i = 0; i <= terrain.width; i++) {
      lowest = Math.min(lowest, heightfieldVertexHeight(terrain, i, j));
    }
  }
  return lowest;
}

/** The highest height among the footprint's own vertices (the apron excluded). */
export function heightfieldMaxHeight(terrain: THeightfieldGrid): number {
  let highest = Number.NEGATIVE_INFINITY;
  for (let j = 0; j <= terrain.length; j++) {
    for (let i = 0; i <= terrain.width; i++) {
      highest = Math.max(highest, heightfieldVertexHeight(terrain, i, j));
    }
  }
  return highest;
}
