import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ChunkCoordinates } from "@/ChunkCoordinates";
import type { TerrainDefinition } from "@/Terrain";
import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";

export interface IGenerateChunkTerrainContext {
  config: LorahworldServerConfig;
  /**
   * Deterministic world seed; generating the same chunk twice for the same
   * seed must yield identical terrain (apart from the generated terrain ids).
   */
  seed: number;
  isTerrainIdTaken: (terrain_id: string) => boolean;
}

/**
 * A terrain generator produces every terrain definition for a single chunk:
 * exactly one walkable surface (flat or ramp) covering the chunk footprint,
 * plus any cliff faces needed to seal vertical gaps towards neighbouring
 * chunks.
 */
export interface IChunkTerrainGenerator {
  id: TerrainGeneratorId;
  generateChunkTerrain: (
    chunkCoords: ChunkCoordinates,
    context: IGenerateChunkTerrainContext,
  ) => TerrainDefinition[];
}
