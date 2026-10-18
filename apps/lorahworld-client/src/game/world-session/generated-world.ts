// generated-world.ts
//
// A real generated world for tests and benchmarks of the client's streaming
// path: chunks made by a terrain generator (biome_v2, the default — rolling
// heightfield tiles, trees, boulders, flowers…) through the common
// package's TerrainMap, exactly as the server generates them, and handed
// out as the chunk payloads the server streams. Deterministic per world id.

import type { OnLoadTerrainEvent, TerrainDefinition } from "@lorahworld/common/Terrain";
import type { TerrainGeneratorId } from "@lorahworld/common/Terrain";
import {
  createEmptyWorldBlockData,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import TerrainMap from "@lorahworld/common/TerrainMap";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import { resolveTerrainGenerator } from "@lorahworld/common/ChunkTerrainGenerator";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";

export interface IGeneratedWorld {
  /** The payload carrying these chunks ([chunk_x, chunk_y] pairs), generating any not yet made. */
  payload: (chunks: readonly (readonly [number, number])[]) => OnLoadTerrainEvent;
}

/** Every [x, y] chunk pair of a square of `radius` chunks around a centre chunk. */
export function chunkSquare(
  center_x: number,
  center_y: number,
  radius: number,
): [number, number][] {
  const chunks: [number, number][] = [];
  for (let x = center_x - radius; x <= center_x + radius; x++) {
    for (let y = center_y - radius; y <= center_y + radius; y++) {
      chunks.push([x, y]);
    }
  }
  return chunks;
}

export function createGeneratedWorld(
  world_id: string = "generated-world",
  generator: TerrainGeneratorId = "biome_v2",
): IGeneratedWorld {
  const blocks = createEmptyWorldBlockData();
  const map = new TerrainMap(
    world_id,
    { terrains: {}, chunks: {} },
    // The generators read only the chunk size from the config
    { chunk_size: DefaultChunkSize } as LorahworldServerConfig,
    { blocks, generator: resolveTerrainGenerator(generator) },
  );
  return {
    payload(chunks) {
      const terrain: TerrainDefinition[] = [];
      const chunkBlocks: WorldBlockDefinition[] = [];
      for (const [chunk_x, chunk_y] of chunks) {
        const coordinates = new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: DefaultChunkSize });
        terrain.push(...map.loadChunkTerrains(coordinates));
        for (const key of blocks.chunks[coordinates.chunk_id] ?? []) {
          chunkBlocks.push(blocks.blocks[key]!);
        }
      }
      return {
        type: "onLoadTerrain",
        terrain,
        blocks: chunkBlocks,
        chunks: chunks.map(([x, y]): [number, number] => [x, y]),
      };
    },
  };
}

export default createGeneratedWorld;
