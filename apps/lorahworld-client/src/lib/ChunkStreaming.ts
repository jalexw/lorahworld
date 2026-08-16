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
   * A square of chunks that should not be queried even when missing —
   * typically the square the server is about to push for this same border
   * cross (config.chunk_render_distance around the player).
   */
  exclude?: { center: readonly [number, number]; radius: number };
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
        Math.abs(x - exclude.center[0]) <= exclude.radius &&
        Math.abs(y - exclude.center[1]) <= exclude.radius;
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
    min_chunk_x <= center_chunk_x + keep_radius_chunks &&
    max_chunk_x >= center_chunk_x - keep_radius_chunks &&
    min_chunk_y <= center_chunk_y + keep_radius_chunks &&
    max_chunk_y >= center_chunk_y - keep_radius_chunks
  );
}
