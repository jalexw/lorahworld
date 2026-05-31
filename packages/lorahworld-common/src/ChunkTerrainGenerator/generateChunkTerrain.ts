import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type {ChunkCoordinates} from "@/ChunkCoordinates";
import type { TerrainDefinition, TerrainType } from "@/Terrain";

export interface IGenerateChunkTerrainInputs {
  chunkCoords: ChunkCoordinates;
  config: LorahworldServerConfig;
  isTerrainIdTaken: (terrain_id: string) => boolean;
}

export default function generateChunkTerrain({
  chunkCoords,
  config,
  isTerrainIdTaken,
}: IGenerateChunkTerrainInputs): TerrainDefinition {
  let uniqueIdFound: boolean = false;
  let unique_id: string = crypto.randomUUID();
  while (!uniqueIdFound) {
    if (isTerrainIdTaken(unique_id)) {
      unique_id = crypto.randomUUID();
    } else {
      uniqueIdFound = true;
    }
  }
  const id: string = unique_id;
  const terrain_type: TerrainType = chunkCoords.y > 0 ? "OCEAN" : "GRASS";
  const chunk_size: number = config.chunk_size;
  return {
    type: "terrain",
    terrain_type,
    geometry_type: "flat",
    length: chunk_size,
    width: chunk_size,
    origin: [chunkCoords.x * chunk_size, 0, chunkCoords.y * chunk_size],
    id,
  };
}
