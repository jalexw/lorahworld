import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ChunkCoordinates } from "@/ChunkCoordinates";
import type { TerrainDefinition } from "@/Terrain/Terrain";
import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import type { WorldBlockDefinition } from "@/Blocks/Block";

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
 *
 * A generator may additionally populate the chunk with voxel blocks (e.g.
 * tree trunks and canopies) via generateChunkBlocks; every returned block's
 * cell must lie inside the chunk footprint, and generation must be
 * deterministic in the seed just like the terrain.
 */
export interface IChunkTerrainGenerator {
  id: TerrainGeneratorId;
  /** Human-readable name, shown wherever generators are listed (e.g. the wiki). */
  display_name: string;
  /** The kind of landscape this generator rolls, in a sentence or two. */
  description: string;
  generateChunkTerrain: (
    chunkCoords: ChunkCoordinates,
    context: IGenerateChunkTerrainContext,
  ) => TerrainDefinition[];
  generateChunkBlocks?: (
    chunkCoords: ChunkCoordinates,
    context: IGenerateChunkTerrainContext,
  ) => WorldBlockDefinition[];
}
