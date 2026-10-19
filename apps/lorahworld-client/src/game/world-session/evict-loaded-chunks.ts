// evict-loaded-chunks.ts
//
// The client's render-distance eviction: forget the terrain and blocks of
// every chunk further from the player's chunk than the streamed radius plus
// a buffer (`EVICTION_BUFFER_CHUNKS`), un-marking those chunks so
// re-approaching them accepts a fresh payload. The blocks go a chunk record
// at a time (`stores/block-chunks/`), so evicting a column costs that
// column, not a pass over every loaded block. Terrain goes a renderer region
// at a time: a region is kept whole while any of it is in range, so the
// trailing edge of a sprint drops regions rather than re-merging each one
// four times, a column per crossing (see `world/terrain/regions/`).

import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import { TERRAIN_REGION_CHUNKS } from "@/game/world/terrain/regions/terrain-regions";

/**
 * How many chunks beyond the streamed radius stay loaded before eviction.
 * The buffer means a player pacing along a chunk border does not evict and
 * re-request the same ring of chunks on every step.
 */
export const EVICTION_BUFFER_CHUNKS = 2 as const satisfies number;

/** Evict everything beyond `streamed_radius` + the buffer from the centre chunk. */
export function evictLoadedChunksOutside(
  center_chunk_x: number,
  center_chunk_y: number,
  streamed_radius: number,
): void {
  const keepRadius: number = streamed_radius + EVICTION_BUFFER_CHUNKS;
  useTerrainStore
    .getState()
    .evictTerrainOutsideChunkRadius(
      center_chunk_x,
      center_chunk_y,
      keepRadius,
      DefaultChunkSize,
      TERRAIN_REGION_CHUNKS,
    );
  useBlocksStore
    .getState()
    .evictBlocksOutsideChunkRadius(center_chunk_x, center_chunk_y, keepRadius);
}

export default evictLoadedChunksOutside;
