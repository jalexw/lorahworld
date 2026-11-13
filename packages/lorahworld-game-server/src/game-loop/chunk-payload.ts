// chunk-payload.ts
//
// One terrainLoaded payload for one player, gathered a chunk at a time: a
// chunk's terrain (generated on a miss) and its blocks, each chunk once.
// Gathering is the bulk of a payload's cost (a forest chunk's blocks), so
// the query budget adds chunks one by one and checks the clock between
// them; posting then only packs what was gathered and hands it over.

import type ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import type { ChunkId } from "@lorahworld/common/ChunkCoordinates";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import type TerrainMap from "@lorahworld/common/TerrainMap";
import {
  blocksInChunk,
  blockCellKey,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { countPerfEvent, measurePerfSpan } from "@lorahworld/common/Perf";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";

export class ChunkPayload {
  private readonly terrains = new Map<string, TerrainDefinition>();
  private readonly blocks = new Map<string, WorldBlockDefinition>();
  private readonly chunkPairs: [number, number][] = [];
  private readonly visited = new Set<ChunkId>();

  public constructor(
    private readonly state: ILorahworldServerGameState,
    private readonly terrainMap: TerrainMap,
  ) {}

  /** How many chunks the payload covers. */
  public get size(): number {
    return this.chunkPairs.length;
  }

  /** Add a chunk's terrain and blocks (generating the chunk first when it does not exist yet). */
  public add(chunk: ChunkCoordinates): void {
    if (this.visited.has(chunk.chunk_id)) {
      return;
    }
    this.visited.add(chunk.chunk_id);
    this.chunkPairs.push([chunk.x, chunk.y]);
    // Loading may generate the chunk (terrain AND blocks) on a miss, so the
    // chunk's blocks are gathered after the load.
    for (const terrain of this.terrainMap.loadChunkTerrains(chunk)) {
      this.terrains.set(terrain.id, terrain);
    }
    for (const block of blocksInChunk(this.state.blocks, chunk.chunk_id)) {
      const [x, y, z] = block.position;
      this.blocks.set(blockCellKey(x, y, z), block);
    }
  }

  /** Send what was gathered to `to_uid`'s room (nothing when empty). */
  public post(broadcaster: IGameTickStateBroadcaster, to_uid?: string): void {
    if (this.terrains.size === 0 && this.blocks.size === 0) {
      return;
    }
    countPerfEvent("terrain.payloads");
    countPerfEvent("terrain.chunksSent", this.chunkPairs.length);
    countPerfEvent("terrain.terrainsSent", this.terrains.size);
    countPerfEvent("terrain.blocksSent", this.blocks.size);
    // Packed, then handed to the main thread (binaries transferred)
    measurePerfSpan("terrain.post", (): void =>
      broadcaster.terrainLoaded(
        {
          type: "onLoadTerrain",
          terrain: [...this.terrains.values()],
          blocks: [...this.blocks.values()],
          chunks: this.chunkPairs,
        },
        to_uid,
      ),
    );
  }
}
