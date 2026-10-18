// ChunkStreaming.ts
//
// Pure helpers behind the client's chunk streaming: deciding which chunks a
// terrain query still needs (the server pushes the chunks immediately around
// the player on every border cross, and chunks already loaded stay current
// through blockPlaced/blockBroken events), and which loaded chunks/terrain
// fall outside the keep radius and can be evicted.

import type { ChunkId } from "@lorahworld/common/ChunkCoordinates";

/** The canonical "(x,y)" id for a chunk coordinate pair. */
export function chunkIdFromPair(chunk_x: number, chunk_y: number): ChunkId {
  return `(${chunk_x},${chunk_y})`;
}

export interface IChunkRangeTuple {
  min: [number, number];
  max: [number, number];
}

export interface IComputeMissingChunkRangesOpts {
  /** Chunk the player stands in. */
  center: readonly [number, number];
  /** How many chunks out the client wants loaded (its render distance). */
  radius: number;
  /** Whether a chunk is already loaded client-side. */
  isChunkLoaded: (chunk_x: number, chunk_y: number) => boolean;
  /**
   * Chunks that should not be queried even when missing because the server
   * is about to push them for this same border cross: the square of
   * config.chunk_render_distance around the player — minus, when the
   * player crossed in from `previous_center`, the square around that chunk
   * (the server only pushes the chunks entering range; anything missing in
   * the overlap, a push that never arrived, is queried like the rest).
   */
  exclude?: {
    center: readonly [number, number];
    radius: number;
    previous_center?: readonly [number, number];
  };
}

function withinSquare(
  x: number,
  y: number,
  center: readonly [number, number],
  radius: number,
): boolean {
  return Math.abs(x - center[0]) <= radius && Math.abs(y - center[1]) <= radius;
}

/**
 * The chunks within `radius` of `center` that the client still needs, as
 * row-wise contiguous ranges for a queryTerrain request. Empty when
 * everything is already covered (then no query should be sent at all).
 */
export function computeMissingChunkRanges({
  center,
  radius,
  isChunkLoaded,
  exclude,
}: IComputeMissingChunkRangesOpts): IChunkRangeTuple[] {
  const ranges: IChunkRangeTuple[] = [];
  for (let y = center[1] - radius; y <= center[1] + radius; y++) {
    let runStart: number | null = null;
    for (let x = center[0] - radius; x <= center[0] + radius + 1; x++) {
      const inSquare = x <= center[0] + radius;
      const excluded =
        !!exclude &&
        withinSquare(x, y, exclude.center, exclude.radius) &&
        !(
          exclude.previous_center &&
          withinSquare(x, y, exclude.previous_center, exclude.radius)
        );
      const missing = inSquare && !excluded && !isChunkLoaded(x, y);
      if (missing && runStart === null) {
        runStart = x;
      } else if (!missing && runStart !== null) {
        ranges.push({ min: [runStart, y], max: [x - 1, y] });
        runStart = null;
      }
    }
  }
  return ranges;
}

export interface ITerrainFootprint {
  /** Minimum-x/minimum-z corner of the footprint (y is surface height). */
  origin: readonly [number, number, number];
  /** Footprint extent along the x axis. */
  width: number;
  /** Footprint extent along the z axis. */
  length: number;
}

/**
 * A footprint edge lying exactly on a chunk line (border cliffs, zero-extent
 * edges) counts as touching the chunks on BOTH sides: nudging the span
 * outward by this much before flooring makes the containment test
 * conservative in that case.
 */
const FOOTPRINT_EDGE_EPSILON = 1e-6;

/**
 * Whether a terrain definition's footprint touches any chunk within the keep
 * radius (Chebyshev) of a center chunk. Border cliffs straddle two chunks,
 * so the span is computed inclusively — over-keeping a definition is
 * harmless, while evicting one whose neighbour chunk is still loaded would
 * leave a visible hole until that chunk is re-streamed.
 */
export function terrainFootprintTouchesChunkSquare(
  terrain: ITerrainFootprint,
  center_chunk_x: number,
  center_chunk_y: number,
  keep_radius_chunks: number,
  chunk_size: number,
): boolean {
  return terrainFootprintTouchesChunkBounds(
    terrain,
    chunkSquareBounds(center_chunk_x, center_chunk_y, keep_radius_chunks),
    chunk_size,
  );
}

/** An inclusive rectangle of chunks. */
export interface IChunkBounds {
  min_x: number;
  max_x: number;
  min_y: number;
  max_y: number;
}

/**
 * The square of `radius` chunks around a centre chunk, rounded out to whole
 * blocks of `align` chunks a side (1: the square itself) — the terrain
 * renderer's regions, so eviction drops a region whole rather than shaving
 * a column off it (and re-merging it) on every border crossing.
 */
export function chunkSquareBounds(
  center_chunk_x: number,
  center_chunk_y: number,
  radius: number,
  align: number = 1,
): IChunkBounds {
  const down = (chunk: number): number => Math.floor(chunk / align) * align;
  return {
    min_x: down(center_chunk_x - radius),
    max_x: down(center_chunk_x + radius) + align - 1,
    min_y: down(center_chunk_y - radius),
    max_y: down(center_chunk_y + radius) + align - 1,
  };
}

/** {@link terrainFootprintTouchesChunkSquare} for any rectangle of chunks. */
export function terrainFootprintTouchesChunkBounds(
  terrain: ITerrainFootprint,
  bounds: IChunkBounds,
  chunk_size: number,
): boolean {
  const min_chunk_x = Math.floor(
    (terrain.origin[0] - FOOTPRINT_EDGE_EPSILON) / chunk_size,
  );
  const max_chunk_x = Math.floor(
    (terrain.origin[0] + terrain.width + FOOTPRINT_EDGE_EPSILON) / chunk_size,
  );
  // Chunk y maps to world z, as in ChunkCoordinates
  const min_chunk_y = Math.floor(
    (terrain.origin[2] - FOOTPRINT_EDGE_EPSILON) / chunk_size,
  );
  const max_chunk_y = Math.floor(
    (terrain.origin[2] + terrain.length + FOOTPRINT_EDGE_EPSILON) / chunk_size,
  );
  return (
    min_chunk_x <= bounds.max_x &&
    max_chunk_x >= bounds.min_x &&
    min_chunk_y <= bounds.max_y &&
    max_chunk_y >= bounds.min_y
  );
}
