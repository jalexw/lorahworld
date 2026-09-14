import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ChunkCoordinates } from "@/ChunkCoordinates";
import type { TerrainDefinition } from "@/Terrain";
import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import type { IStructurePlan } from "@/Structures/StructureType";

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
 *
 * A generator that builds structures (goblin camps, wizard totems — see
 * @/Structures) also reports *where* through planChunkStructures, so the
 * server can rouse a structure's garrison when a player comes near without
 * re-reading the chunk's blocks; the same plans must be what
 * generateChunkBlocks built from.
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
  planChunkStructures?: (
    chunkCoords: ChunkCoordinates,
    context: IGenerateChunkTerrainContext,
  ) => IStructurePlan[];
}
