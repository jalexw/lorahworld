import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import ChunkCoordinates, { type ChunkId } from "@/ChunkCoordinates";
import { generateChunkTerrain } from "@/ChunkTerrainGenerator";
import {
  createTerrainDefinitionSchema,
  type TerrainDefinition,
} from "./Terrain";
import type { z as zod } from "zod";

type Terrain_UUID = string;

/** Terrain ID => Terrain Definition Object */
type TerrainDefinitionMap = Record<Terrain_UUID, TerrainDefinition>;
/** Chunk ID => Terrain Definition Object */
type ChunkTerrainMap = Record<`(${number},${number})`, Terrain_UUID[]>;

interface IWorldTerrainData {
  terrains: TerrainDefinitionMap;
  chunks: ChunkTerrainMap;
}

class TerrainMap {
  public static schema(z: typeof zod) {
    return z
      .object({
        terrains: z.record(z.string().uuid(), createTerrainDefinitionSchema(z)),
        chunks: z.record(z.string(), z.string().uuid().array()),
      })
      .required({
        terrains: true,
        chunks: true,
      })
      .strict();
  }

  private worldTerrain: IWorldTerrainData;
  private readonly config: LorahworldServerConfig;

  public get data(): IWorldTerrainData {
    return this.worldTerrain;
  }

  protected generateChunk(
    chunkCoords: ChunkCoordinates,
    config: LorahworldServerConfig,
  ): TerrainDefinition {
    return generateChunkTerrain({
      chunkCoords,
      config,
      isTerrainIdTaken: (terrain_id: string) =>
        !!this.worldTerrain.terrains[terrain_id],
    });
  }

  public constructor(
    terrain: IWorldTerrainData,
    config: LorahworldServerConfig,
  ) {
    this.worldTerrain = terrain;
    this.config = config;
  }

  public loadChunkTerrains(
    chunkCoords: ChunkCoordinates,
  ): readonly TerrainDefinition[] {
    const chunk_id: ChunkId = chunkCoords.chunk_id;
    const terrain_ids: readonly string[] =
      this.worldTerrain.chunks[chunk_id] ?? [];
    if (terrain_ids.length === 0) {
      // no terrains exist! generate for this chunk!
      const newTerrain = this.generateChunk(chunkCoords, this.config);
      this.worldTerrain.terrains[newTerrain.id] = newTerrain;
      this.worldTerrain.chunks[chunk_id] = [newTerrain.id];
      return [newTerrain];
    }
    const terrains: readonly TerrainDefinition[] = [
      ...terrain_ids
        .map((terrain_id) => this.worldTerrain.terrains[terrain_id])
        .filter((t) => !!t),
    ];
    return terrains;
  }
}

export { TerrainMap, TerrainMap as default };
