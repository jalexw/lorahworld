// TerrainGeometry.ts
//
// Shared geometry helpers for terrain definitions. Both the client renderer
// and the (client + server) physics use these so that what players see is
// exactly what they collide with.

import {
  isSurfaceTerrainDefinition,
  type CliffTerrainDefinition,
  type SurfaceTerrainDefinition,
  type TerrainDefinition,
} from "@/Terrain/Terrain";

/** World units of elevation per terrain height level */
export const TERRAIN_HEIGHT_STEP = 1 as const satisfies number;

/**
 * Maximum rise a player can walk up in a single physics step. Ramps stay well
 * below this per-frame, while cliffs (>= 1 height level) exceed it and act as
 * walls unless the player is mid-jump and already above the ledge.
 */
export const MAX_PLAYER_STEP_UP_HEIGHT = 0.55 as const satisfies number;

/** Ground height assumed where no terrain has been loaded/generated yet */
export const DEFAULT_GROUND_HEIGHT = 0 as const satisfies number;

export type TGroundHeightSampler = (x: number, z: number) => number;

/**
 * Height of a walkable terrain surface at world position (x, z), or null if
 * the position lies outside the footprint or the terrain is a cliff face
 * (cliffs are vertical, so they have no walkable surface).
 *
 * Footprint bounds are inclusive on all edges so adjacent tiles agree about
 * their shared border.
 */
export function terrainSurfaceHeightAt(
  terrain: TerrainDefinition,
  x: number,
  z: number,
): number | null {
  if (!isSurfaceTerrainDefinition(terrain)) {
    return null;
  }
  const [ox, oy, oz] = terrain.origin;
  const { width, length } = terrain;
  if (x < ox || x > ox + width || z < oz || z > oz + length) {
    return null;
  }
  if (terrain.geometry_type === "flat") {
    return oy;
  }
  // Ramps: interpolate along the ascent axis.
  const tx = width > 0 ? (x - ox) / width : 0;
  const tz = length > 0 ? (z - oz) / length : 0;
  switch (terrain.ascending) {
    case "east":
      return oy + terrain.rise * tx;
    case "west":
      return oy + terrain.rise * (1 - tx);
    case "south":
      return oy + terrain.rise * tz;
    case "north":
      return oy + terrain.rise * (1 - tz);
  }
}

export interface ITerrainSurfaceCornerHeights {
  /** Height at (origin.x, origin.z) */
  north_west: number;
  /** Height at (origin.x + width, origin.z) */
  north_east: number;
  /** Height at (origin.x, origin.z + length) */
  south_west: number;
  /** Height at (origin.x + width, origin.z + length) */
  south_east: number;
}

/** Surface heights at the 4 footprint corners of a walkable terrain piece */
export function terrainSurfaceCornerHeights(
  terrain: SurfaceTerrainDefinition,
): ITerrainSurfaceCornerHeights {
  const [ox, , oz] = terrain.origin;
  const { width, length } = terrain;
  const heightAt = (x: number, z: number): number => {
    const height = terrainSurfaceHeightAt(terrain, x, z);
    if (height === null) {
      throw new Error(
        "Expected terrain surface to cover its own footprint corner!",
      );
    }
    return height;
  };
  return {
    north_west: heightAt(ox, oz),
    north_east: heightAt(ox + width, oz),
    south_west: heightAt(ox, oz + length),
    south_east: heightAt(ox + width, oz + length),
  };
}

export interface ICliffFaceCorners {
  /** Bottom-of-face corner at the segment start */
  bottom_start: [number, number, number];
  /** Bottom-of-face corner at the segment end */
  bottom_end: [number, number, number];
  /** Top-of-face corner at the segment start */
  top_start: [number, number, number];
  /** Top-of-face corner at the segment end */
  top_end: [number, number, number];
}

/** The 4 corners of a (possibly trapezoid) vertical cliff face */
export function cliffFaceCorners(
  cliff: CliffTerrainDefinition,
): ICliffFaceCorners {
  const [ox, base_start, oz] = cliff.origin;
  const end_x = ox + cliff.width;
  const end_z = oz + cliff.length;
  return {
    bottom_start: [ox, base_start, oz],
    bottom_end: [end_x, cliff.base_end, end_z],
    top_start: [ox, cliff.top_start, oz],
    top_end: [end_x, cliff.top_end, end_z],
  };
}

function spatialBucketKey(bucket_x: number, bucket_z: number): string {
  return `${bucket_x},${bucket_z}`;
}

/**
 * Builds a ground height sampler over a set of terrain definitions.
 *
 * Surfaces are indexed into a spatial hash with cells of `bucket_size` world
 * units (any positive size works; the chunk size is a natural choice). At a
 * sampled point covered by multiple surfaces (e.g. shared tile borders) the
 * highest surface wins; where no surface exists the sampler reports
 * DEFAULT_GROUND_HEIGHT.
 */
export function createTerrainHeightSampler(
  terrains: Iterable<TerrainDefinition>,
  bucket_size: number,
): TGroundHeightSampler {
  if (
    typeof bucket_size !== "number" ||
    !Number.isFinite(bucket_size) ||
    bucket_size <= 0
  ) {
    throw new TypeError("Expected 'bucket_size' to be a positive number!");
  }

  const buckets = new Map<string, SurfaceTerrainDefinition[]>();
  for (const terrain of terrains) {
    if (!isSurfaceTerrainDefinition(terrain)) {
      continue; // cliff faces are vertical; they never provide ground height
    }
    const [ox, , oz] = terrain.origin;
    const min_bucket_x = Math.floor(ox / bucket_size);
    const max_bucket_x = Math.floor((ox + terrain.width) / bucket_size);
    const min_bucket_z = Math.floor(oz / bucket_size);
    const max_bucket_z = Math.floor((oz + terrain.length) / bucket_size);
    for (let bx = min_bucket_x; bx <= max_bucket_x; bx++) {
      for (let bz = min_bucket_z; bz <= max_bucket_z; bz++) {
        const key = spatialBucketKey(bx, bz);
        const bucket = buckets.get(key);
        if (bucket) {
          bucket.push(terrain);
        } else {
          buckets.set(key, [terrain]);
        }
      }
    }
  }

  return function sampleGroundHeight(x: number, z: number): number {
    const key = spatialBucketKey(
      Math.floor(x / bucket_size),
      Math.floor(z / bucket_size),
    );
    const candidates = buckets.get(key);
    if (!candidates) {
      return DEFAULT_GROUND_HEIGHT;
    }
    let highest: number | null = null;
    for (const candidate of candidates) {
      const height = terrainSurfaceHeightAt(candidate, x, z);
      if (height !== null && (highest === null || height > highest)) {
        highest = height;
      }
    }
    return highest ?? DEFAULT_GROUND_HEIGHT;
  };
}
