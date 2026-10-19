// synced-terrain-index.ts
//
// A terrain height index kept in step with the terrain store's map by
// adding the pieces that arrived and removing the ones evicted, instead of
// being rebuilt from every loaded piece whenever the map changes (which it
// does with every streamed payload). Pure: callers pass the map.

import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { TerrainHeightIndex } from "@lorahworld/common/TerrainGeometry";

export interface ITerrainIndexSync {
  added: number;
  removed: number;
}

export class SyncedTerrainHeightIndex {
  public readonly index: TerrainHeightIndex;
  private readonly indexed = new Map<string, TerrainDefinition>();
  private synced_map: Readonly<Record<string, TerrainDefinition>> | null = null;

  public constructor(bucket_size: number) {
    this.index = new TerrainHeightIndex(bucket_size);
  }

  /** Bring the index up to date with the terrain map (nothing to do for the same map object). */
  public sync(terrain_map: Readonly<Record<string, TerrainDefinition>>): ITerrainIndexSync {
    const sync: ITerrainIndexSync = { added: 0, removed: 0 };
    if (terrain_map === this.synced_map) {
      return sync;
    }
    this.synced_map = terrain_map;
    let held = 0;
    for (const id in terrain_map) {
      held++;
      const terrain = terrain_map[id]!;
      const before = this.indexed.get(id);
      if (before === terrain) {
        continue;
      }
      if (before) {
        this.index.remove(before);
        sync.removed++;
      }
      this.index.add(terrain);
      this.indexed.set(id, terrain);
      sync.added++;
    }
    // Every held piece is indexed now, so anything more was evicted
    if (this.indexed.size > held) {
      for (const [id, terrain] of this.indexed) {
        if (!(id in terrain_map)) {
          this.index.remove(terrain);
          this.indexed.delete(id);
          sync.removed++;
        }
      }
    }
    return sync;
  }
}

export default SyncedTerrainHeightIndex;
