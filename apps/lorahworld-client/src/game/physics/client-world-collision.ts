// client-world-collision.ts
//
// What the client's prediction collides with — the loaded terrain and every
// solid block as a 3D cell, the same world the server simulates — kept up
// to date as chunks stream in and out rather than rebuilt from everything
// loaded on each change: a terrain piece that arrived is added and an
// evicted one removed, and a chunk whose block record changed is re-read.
// Rebuilding was 40-50 ms per streamed payload at render distance 14 (36k
// blocks), several payloads per border crossing. The collision object is
// live: give it to the physics engine once and sync it on store changes.

import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { SolidBlockColumnIndex } from "@lorahworld/common/Blocks";
import type { IWorldCollision } from "@lorahworld/common/physics";
import type { TBlockChunk, TBlockChunks } from "@/stores/block-chunks";
import { SyncedTerrainHeightIndex } from "@/game/world/terrain/synced-terrain-index";

export interface IClientWorldCollisionSync {
  terrain_added: number;
  terrain_removed: number;
  chunks_indexed: number;
  chunks_removed: number;
}

export class ClientWorldCollision {
  private readonly terrain: SyncedTerrainHeightIndex;
  private readonly blockColumns = new SolidBlockColumnIndex();
  private readonly indexedChunks = new Map<string, TBlockChunk>();
  private synced_chunks: TBlockChunks | null = null;
  public readonly collision: IWorldCollision;

  public constructor(chunk_size: number) {
    this.terrain = new SyncedTerrainHeightIndex(chunk_size);
    this.collision = {
      sampleTerrainHeight: this.terrain.index.sample,
      solidBlockCellsInColumn: this.blockColumns.cellsInColumn,
      sampleWaterLevel: this.terrain.index.sampleWater,
    };
  }

  /** Bring the collision up to date with the stores' terrain and blocks. */
  public sync(
    terrain_map: Readonly<Record<string, TerrainDefinition>>,
    block_chunks: TBlockChunks,
  ): IClientWorldCollisionSync {
    const { added, removed } = this.terrain.sync(terrain_map);
    const sync: IClientWorldCollisionSync = {
      terrain_added: added,
      terrain_removed: removed,
      chunks_indexed: 0,
      chunks_removed: 0,
    };
    if (block_chunks === this.synced_chunks) {
      return sync;
    }
    this.synced_chunks = block_chunks;
    for (const [chunk_id, chunk] of block_chunks) {
      if (this.indexedChunks.get(chunk_id) !== chunk) {
        this.blockColumns.setChunkBlocks(chunk_id, chunk.values());
        this.indexedChunks.set(chunk_id, chunk);
        sync.chunks_indexed++;
      }
    }
    if (this.indexedChunks.size > block_chunks.size) {
      for (const chunk_id of this.indexedChunks.keys()) {
        if (!block_chunks.has(chunk_id)) {
          this.blockColumns.removeChunk(chunk_id);
          this.indexedChunks.delete(chunk_id);
          sync.chunks_removed++;
        }
      }
    }
    return sync;
  }
}

export default ClientWorldCollision;
