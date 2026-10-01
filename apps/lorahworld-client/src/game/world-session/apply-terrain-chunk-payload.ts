// apply-terrain-chunk-payload.ts
//
// Store a streamed chunk payload (terrain + voxel blocks) the
// `terrainLoaded` handler has validated. Deduplicated against what the
// client already holds: the server re-streams the whole square around a
// player on every chunk border cross, but loaded chunks stay current
// through the live blockPlaced/blockBroken events, so re-applying their
// payload would only churn rendering and physics.
//
// The chunk marks this trusts are why a world's chunks must never outlive
// it (see clear-world-scoped-stores.ts): a payload carries no world id, so a
// mark left by another world hides this world's blocks for that chunk.

import type {
  OnLoadTerrainEvent,
  TerrainDefinition,
} from "@lorahworld/common/Terrain";
import { blockCellChunkId } from "@lorahworld/common/Blocks";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import { chunkIdFromPair } from "@/lib/ChunkStreaming";
import { measurePerf } from "@/game/perf/frame-profiler-instance";

/** How much of a payload was new to the client. */
export interface ITerrainChunkPayloadApplied {
  terrain: number;
  blocks: number;
}

export function applyTerrainChunkPayload(
  event: OnLoadTerrainEvent,
): ITerrainChunkPayloadApplied {
  const terrainState = useTerrainStore.getState();
  const loaded = terrainState.loaded_chunks;
  // Terrain definitions are immutable once generated: skipping known ids
  // preserves the map's identity when nothing new arrived.
  const newTerrain: TerrainDefinition[] = event.terrain.filter(
    (terrain) => !terrainState.terrain_map[terrain.id],
  );
  // A block belongs to exactly one chunk; blocks of loaded chunks are
  // already current (or have a local edit in flight, which saveBlocks
  // respects). Chunk payloads may omit blocks (older servers).
  const newBlocks = (event.blocks ?? []).filter(
    (block) =>
      !loaded[
        blockCellChunkId(block.position[0], block.position[2], DefaultChunkSize)
      ],
  );

  measurePerf("terrain.save", (): void =>
    terrainState.saveTerrainDefinitions(newTerrain),
  );
  if (newBlocks.length > 0) {
    measurePerf("blocks.save", (): void =>
      useBlocksStore.getState().saveBlocks(newBlocks),
    );
  }
  const payloadChunks = event.chunks ?? [];
  if (payloadChunks.length > 0) {
    terrainState.markChunksLoaded(
      payloadChunks.map(([x, y]) => chunkIdFromPair(x, y)),
    );
  }
  return { terrain: newTerrain.length, blocks: newBlocks.length };
}

export default applyTerrainChunkPayload;
