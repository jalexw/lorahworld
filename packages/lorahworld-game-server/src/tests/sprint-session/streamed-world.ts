// streamed-world.ts
//
// What a client knows of the world: exactly the chunks the server streamed
// to it, and nothing the server holds besides. The sprint session's
// prediction twin collides with this — terrain indexed as it arrives,
// blocks a chunk at a time, as the real client's world collision does — so
// a chunk the server forgot to send, or sent late, shows up as the twin
// mispredicting (a rubber-band in the game).

import { blockCellChunkId, SolidBlockColumnIndex, type WorldBlockDefinition } from "@lorahworld/common/Blocks";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import type { IWorldCollision } from "@lorahworld/common/physics";
import type { OnLoadTerrainEvent } from "@lorahworld/common/Terrain";
import { TerrainHeightIndex } from "@lorahworld/common/TerrainGeometry";

export class StreamedWorld {
  private readonly terrain: TerrainHeightIndex;
  private readonly terrainIds = new Set<string>();
  private readonly blockColumns = new SolidBlockColumnIndex();
  private readonly chunks = new Set<string>();
  /** Chunks received since {@link countResendsFromNow}. */
  private readonly sentSince = new Set<string>();
  public readonly collision: IWorldCollision;
  /** Chunks sent again that were already sent since {@link countResendsFromNow}. */
  public resent_chunks = 0;

  public constructor(private readonly chunk_size: number) {
    this.terrain = new TerrainHeightIndex(chunk_size);
    this.collision = {
      sampleTerrainHeight: this.terrain.sample,
      solidBlockCellsInColumn: this.blockColumns.cellsInColumn,
      sampleWaterLevel: this.terrain.sampleWater,
    };
  }

  /** Take in a terrainLoaded payload sent to this client. */
  public receive(event: OnLoadTerrainEvent): void {
    for (const terrain of event.terrain) {
      if (!this.terrainIds.has(terrain.id)) {
        this.terrainIds.add(terrain.id);
        this.terrain.add(terrain);
      }
    }
    const byChunk = new Map<string, WorldBlockDefinition[]>();
    for (const block of event.blocks ?? []) {
      const chunk_id = blockCellChunkId(block.position[0], block.position[2], this.chunk_size);
      byChunk.set(chunk_id, [...(byChunk.get(chunk_id) ?? []), block]);
    }
    for (const [x, y] of event.chunks ?? []) {
      const chunk_id = `(${x},${y})`;
      if (this.sentSince.has(chunk_id)) {
        this.resent_chunks++;
      }
      this.sentSince.add(chunk_id);
      this.chunks.add(chunk_id);
      this.blockColumns.setChunkBlocks(chunk_id, byChunk.get(chunk_id) ?? []);
    }
  }

  /** Start counting re-sent chunks afresh (what was sent before no longer counts). */
  public countResendsFromNow(): void {
    this.sentSince.clear();
    this.resent_chunks = 0;
  }

  /** How many chunks within `radius` of the one holding `position` this client lacks. */
  public missingAround(position: readonly [number, number, number], radius: number): number {
    const center = ChunkCoordinates.fromWorldPositionTuple([...position], this.chunk_size);
    let missing = 0;
    for (let x = center.x - radius; x <= center.x + radius; x++) {
      for (let y = center.y - radius; y <= center.y + radius; y++) {
        if (!this.chunks.has(`(${x},${y})`)) {
          missing++;
        }
      }
    }
    return missing;
  }
}

export default StreamedWorld;
