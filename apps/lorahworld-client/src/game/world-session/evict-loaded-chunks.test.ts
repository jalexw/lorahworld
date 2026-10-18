import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import useTerrainStore from "@/stores/useTerrainStore";
import { getBlockAtCell } from "@/stores/useBlocksStore";
import { applyTerrainChunkPayload } from "./apply-terrain-chunk-payload";
import { clearWorldScopedStores } from "./clear-world-scoped-stores";
import { evictLoadedChunksOutside, EVICTION_BUFFER_CHUNKS } from "./evict-loaded-chunks";
import { chunkPayload, chunkTile } from "./test-fixtures";

beforeEach(clearWorldScopedStores);
afterEach(clearWorldScopedStores);

describe("evictLoadedChunksOutside", () => {
  test("drops blocks a chunk at a time, terrain a whole region at a time", () => {
    // Chunks 0..11 along x (regions of four chunks: 0..3, 4..7, 8..11), each
    // with a tile and a block
    const tiles = Array.from({ length: 12 }, (_, x) => chunkTile(x, "GRASS"));
    applyTerrainChunkPayload(
      chunkPayload(
        tiles,
        tiles.map((_, x) => createWorldBlock("STONE", [x * 10 + 5, 1, 5])),
      ),
    );
    // Keep chunks 5..11: a streamed radius that, with the buffer, keeps 3
    // chunks either side of chunk 8
    evictLoadedChunksOutside(8, 0, 3 - EVICTION_BUFFER_CHUNKS);
    const { terrain_map, loaded_chunks } = useTerrainStore.getState();
    const tileChunks = Object.values(terrain_map)
      .map((tile) => tile.origin[0] / 10)
      .sort((a, b) => a - b);
    // Chunk 5's region (4..7) is still partly in range: kept whole
    expect(tileChunks).toEqual([4, 5, 6, 7, 8, 9, 10, 11]);
    // ...but chunk 4 itself is out of range: unmarked, its block gone
    expect(loaded_chunks["(4,0)"]).toBeUndefined();
    expect(loaded_chunks["(5,0)"]).toBe(true);
    expect(getBlockAtCell(45, 1, 5)).toBeUndefined();
    expect(getBlockAtCell(55, 1, 5)).toBeDefined();
  });
});
