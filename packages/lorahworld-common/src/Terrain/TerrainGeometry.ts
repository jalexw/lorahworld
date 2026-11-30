// TerrainGeometry.ts
//
// Shared geometry helpers for terrain definitions. Both the client renderer
// and the (client + server) physics use these so that what players see is
// exactly what they collide with.

// From the schema module, not the `@/Terrain` barrel: the barrel loads the
// terrain generators, which load this
import {
  isSurfaceTerrainDefinition,
  type CliffTerrainDefinition,
  type SurfaceTerrainDefinition,
  type TerrainDefinition,
} from "./Terrain";
import {
  heightfieldSurfaceHeightAt,
  heightfieldSurfaceTerrainTypeAt,
  heightfieldWaterLevelAt,
} from "./heightfield";
import type { TerrainType } from "./Terrain";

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
 * The surface height of open water over (x, z) — water a body wades into
 * and sinks in — or null where there is none (dry ground, ice, or nothing
 * loaded).
 */
export type TWaterLevelSampler = (x: number, z: number) => number | null;

/** The material the ground at (x, z) shows, or null where no terrain covers it. */
export type TSurfaceTypeSampler = (x: number, z: number) => TerrainType | null;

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
  if (terrain.geometry_type === "heightfield") {
    return heightfieldSurfaceHeightAt(terrain, x, z);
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

/**
 * The surface height of the open water a terrain piece holds over (x, z),
 * or null where it holds none (only heightfield tiles hold water).
 */
export function terrainWaterLevelAt(
  terrain: TerrainDefinition,
  x: number,
  z: number,
): number | null {
  return terrain.geometry_type === "heightfield"
    ? heightfieldWaterLevelAt(terrain, x, z)
    : null;
}

/**
 * The material a body standing at (x, z) of a surface stands on: the
 * piece's terrain type, except on a heightfield, where it is read per
 * block column (sand along the shore, rock on steep slopes, ice over frozen
 * water — see `heightfield/heightfield-cells.ts`). Null off the piece.
 */
export function terrainSurfaceTypeAt(
  terrain: SurfaceTerrainDefinition,
  x: number,
  z: number,
): TerrainType | null {
  if (terrain.geometry_type === "heightfield") {
    return heightfieldSurfaceTerrainTypeAt(terrain, x, z);
  }
  return terrainSurfaceHeightAt(terrain, x, z) === null ? null : terrain.terrain_type;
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
 * The walkable terrain surfaces bucketed into a spatial hash with cells of
 * `bucket_size` world units (any positive size works; the chunk size is a
 * natural choice), answering the ground height at a point: at a point
 * covered by several surfaces (e.g. shared tile borders) the highest wins;
 * where none exists, DEFAULT_GROUND_HEIGHT — and the open water over it
 * (`sampleWater`). Surfaces can be added one at a time, so a world's index
 * grows with the chunks generated instead of being rebuilt from every
 * surface.
 */
export class TerrainHeightIndex {
  private readonly buckets = new Map<string, SurfaceTerrainDefinition[]>();

  public constructor(private readonly bucket_size: number) {
    if (typeof bucket_size !== "number" || !Number.isFinite(bucket_size) || bucket_size <= 0) {
      throw new TypeError("Expected 'bucket_size' to be a positive number!");
    }
  }

  /** Index a terrain piece (cliff faces are vertical; they never provide ground height). */
  public add(terrain: TerrainDefinition): void {
    if (!isSurfaceTerrainDefinition(terrain)) {
      return;
    }
    this.forEachBucketKey(terrain, (key): void => {
      const bucket = this.buckets.get(key);
      if (bucket) {
        bucket.push(terrain);
      } else {
        this.buckets.set(key, [terrain]);
      }
    });
  }

  /** Forget a piece {@link add} indexed (a client evicting the chunk it lies in). */
  public remove(terrain: TerrainDefinition): void {
    if (!isSurfaceTerrainDefinition(terrain)) {
      return;
    }
    this.forEachBucketKey(terrain, (key): void => {
      const bucket = this.buckets.get(key);
      const at: number = bucket?.indexOf(terrain) ?? -1;
      if (!bucket || at < 0) {
        return;
      }
      bucket.splice(at, 1);
      if (bucket.length === 0) {
        this.buckets.delete(key);
      }
    });
  }

  private forEachBucketKey(terrain: SurfaceTerrainDefinition, visit: (key: string) => void): void {
    const size: number = this.bucket_size;
    const [ox, , oz] = terrain.origin;
    const max_bucket_x = Math.floor((ox + terrain.width) / size);
    const max_bucket_z = Math.floor((oz + terrain.length) / size);
    for (let bx = Math.floor(ox / size); bx <= max_bucket_x; bx++) {
      for (let bz = Math.floor(oz / size); bz <= max_bucket_z; bz++) {
        visit(spatialBucketKey(bx, bz));
      }
    }
  }

  public readonly sample: TGroundHeightSampler = (x: number, z: number): number => {
    const candidates = this.buckets.get(
      spatialBucketKey(Math.floor(x / this.bucket_size), Math.floor(z / this.bucket_size)),
    );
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

  /**
   * The material the ground at (x, z) shows (see {@link terrainSurfaceTypeAt}):
   * where surfaces overlap, the highest one's, as for `sample` — or null
   * where no terrain covers the point.
   */
  public readonly sampleSurfaceType: TSurfaceTypeSampler = (x: number, z: number): TerrainType | null => {
    const candidates = this.buckets.get(
      spatialBucketKey(Math.floor(x / this.bucket_size), Math.floor(z / this.bucket_size)),
    );
    if (!candidates) {
      return null;
    }
    let highest: number | null = null;
    let type: TerrainType | null = null;
    for (const candidate of candidates) {
      const height = terrainSurfaceHeightAt(candidate, x, z);
      if (height !== null && (highest === null || height > highest)) {
        highest = height;
        type = terrainSurfaceTypeAt(candidate, x, z);
      }
    }
    return type;
  };

  /**
   * The open water's surface over (x, z), or null where none stands above
   * the ground there. Where tiles meet, the highest ground wins as for
   * `sample`, so the ice at the edge of a frozen tile keeps a body on it.
   */
  public readonly sampleWater: TWaterLevelSampler = (x: number, z: number): number | null => {
    const candidates = this.buckets.get(
      spatialBucketKey(Math.floor(x / this.bucket_size), Math.floor(z / this.bucket_size)),
    );
    if (!candidates) {
      return null;
    }
    let ground: number | null = null;
    let water: number | null = null;
    for (const candidate of candidates) {
      if (candidate.geometry_type !== "heightfield") {
        const height = terrainSurfaceHeightAt(candidate, x, z);
        if (height !== null && (ground === null || height > ground)) {
          ground = height;
        }
        continue;
      }
      const height = heightfieldSurfaceHeightAt(candidate, x, z);
      if (height === null) {
        continue;
      }
      if (ground === null || height > ground) {
        ground = height;
      }
      const level = heightfieldWaterLevelAt(candidate, x, z);
      if (level !== null && (water === null || level > water)) {
        water = level;
      }
    }
    return water !== null && ground !== null && water > ground ? water : null;
  };
}

/** A water level sampler over a fixed set of terrain definitions (see TerrainHeightIndex). */
export function createTerrainWaterSampler(
  terrains: Iterable<TerrainDefinition>,
  bucket_size: number,
): TWaterLevelSampler {
  const index = new TerrainHeightIndex(bucket_size);
  for (const terrain of terrains) {
    index.add(terrain);
  }
  return index.sampleWater;
}

/** A ground height sampler over a fixed set of terrain definitions (see TerrainHeightIndex). */
export function createTerrainHeightSampler(
  terrains: Iterable<TerrainDefinition>,
  bucket_size: number,
): TGroundHeightSampler {
  const index = new TerrainHeightIndex(bucket_size);
  for (const terrain of terrains) {
    index.add(terrain);
  }
  return index.sample;
}
