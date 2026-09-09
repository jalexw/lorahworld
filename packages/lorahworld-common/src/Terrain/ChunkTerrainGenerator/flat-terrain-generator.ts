import type { TerrainDefinition, TerrainType } from "@/Terrain/Terrain";
import type { IChunkTerrainGenerator } from "./IChunkTerrainGenerator";
import generateUniqueTerrainId from "./generateUniqueTerrainId";

export const FLAT_TERRAIN_GENERATOR_ID = "flat_v1" as const;

/**
 * The original Lorahworld terrain generator: an endless flat world at y=0
 * with grass to the north of the origin and ocean to the south.
 */
export const FlatTerrainGenerator: IChunkTerrainGenerator = {
  id: FLAT_TERRAIN_GENERATOR_ID,
  display_name: "Flat World",
  description:
    "The original Lorahworld terrain: one endless flat plane at height 0, " +
    "grass to the north of the origin and ocean to the south.",
  generateChunkTerrain(chunkCoords, { config, isTerrainIdTaken }) {
    const terrain_type: TerrainType = chunkCoords.y > 0 ? "OCEAN" : "GRASS";
    const chunk_size: number = config.chunk_size;
    const terrain: TerrainDefinition = {
      type: "terrain",
      terrain_type,
      geometry_type: "flat",
      length: chunk_size,
      width: chunk_size,
      origin: [chunkCoords.x * chunk_size, 0, chunkCoords.y * chunk_size],
      id: generateUniqueTerrainId(isTerrainIdTaken),
    };
    return [terrain];
  },
};

export default FlatTerrainGenerator;
