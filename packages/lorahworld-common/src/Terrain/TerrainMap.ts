import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import ChunkCoordinates, { type ChunkId } from "@/ChunkCoordinates";
import {
  hashStringToSeed,
  resolveTerrainGenerator,
  type IChunkTerrainGenerator,
  type IGenerateChunkTerrainContext,
} from "@/Terrain/ChunkTerrainGenerator";
import {
  createTerrainDefinitionSchema,
  type TerrainDefinition,
} from "./Terrain";
import type { z as zod } from "zod";
import { WorldId } from "@/WorldDefinition";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import { setWorldBlock, type IWorldBlockData } from "@/Blocks/WorldBlockData";
import { countPerfEvent, measurePerfSpan } from "@/Perf";
import { noteChunkTerrainGenerated } from "./terrain-generation-journal";

type Terrain_UUID = string;

/** Terrain ID => Terrain Definition Object */
type TerrainDefinitionMap = Record<Terrain_UUID, TerrainDefinition>;
/** Chunk ID => Terrain Definition Object */
type ChunkTerrainMap = Record<`(${number},${number})`, Terrain_UUID[]>;

export interface IWorldTerrainData {
  terrains: TerrainDefinitionMap;
  chunks: ChunkTerrainMap;
}

export type TOnChunkTerrainGenerated = (
  chunkCoords: ChunkCoordinates,
  terrains: readonly TerrainDefinition[],
  blocks: readonly WorldBlockDefinition[],
) => void;

export interface ITerrainMapOptions {
  /** Override the generator resolved from config.terrain_generator */
  generator?: IChunkTerrainGenerator;
  /**
   * The world's voxel block record. When attached, generating a chunk's
   * terrain also generates the chunk's blocks (trees etc.) into it; without
   * it, block generation is skipped (e.g. lightweight geometry-only uses).
   */
  blocks?: IWorldBlockData;
  /**
   * Invoked whenever terrain for a chunk is generated for the first time
   * (e.g. so the server can persist the new chunk to the database).
   */
  onChunkGenerated?: TOnChunkTerrainGenerated;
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
  private readonly world_id: WorldId;
  private readonly config: LorahworldServerConfig;
  private readonly generator: IChunkTerrainGenerator;
  private readonly seed: number;
  private readonly blocks: IWorldBlockData | undefined;
  private readonly onChunkGenerated: TOnChunkTerrainGenerated | undefined;

  public get data(): IWorldTerrainData {
    return this.worldTerrain;
  }

  protected generateChunk(
    chunkCoords: ChunkCoordinates,
  ): readonly TerrainDefinition[] {
    const context: IGenerateChunkTerrainContext = {
      config: this.config,
      seed: this.seed,
      isTerrainIdTaken: (terrain_id: string) =>
        !!this.worldTerrain.terrains[terrain_id],
    };
    return this.generator.generateChunkTerrain(chunkCoords, context);
  }

  protected generateChunkBlocks(
    chunkCoords: ChunkCoordinates,
  ): readonly WorldBlockDefinition[] {
    if (!this.blocks || !this.generator.generateChunkBlocks) {
      return [];
    }
    const context: IGenerateChunkTerrainContext = {
      config: this.config,
      seed: this.seed,
      isTerrainIdTaken: (terrain_id: string) =>
        !!this.worldTerrain.terrains[terrain_id],
    };
    const generated = this.generator.generateChunkBlocks(chunkCoords, context);
    for (const block of generated) {
      setWorldBlock(this.blocks, block, this.config.chunk_size);
    }
    return generated;
  }

  public constructor(
    world_id: WorldId,
    terrain: IWorldTerrainData,
    config: LorahworldServerConfig,
    opts: ITerrainMapOptions = {},
  ) {
    this.world_id = world_id;
    this.worldTerrain = terrain;
    this.config = config;
    this.generator =
      opts.generator ?? resolveTerrainGenerator(config.default_terrain_generator);
    this.seed = hashStringToSeed(this.world_id);
    this.blocks = opts.blocks;
    this.onChunkGenerated = opts.onChunkGenerated;
  }

  public loadChunkTerrains(
    chunkCoords: ChunkCoordinates,
  ): readonly TerrainDefinition[] {
    const chunk_id: ChunkId = chunkCoords.chunk_id;
    const terrain_ids: readonly string[] =
      this.worldTerrain.chunks[chunk_id] ?? [];
    if (terrain_ids.length === 0) {
      // no terrains exist! generate for this chunk!
      countPerfEvent("terrain.chunksGenerated");
      return measurePerfSpan("terrain.generateChunk", () => {
        const newTerrains = measurePerfSpan("terrain.generateSurface", () =>
          this.generateChunk(chunkCoords),
        );
        for (const newTerrain of newTerrains) {
          this.worldTerrain.terrains[newTerrain.id] = newTerrain;
        }
        this.worldTerrain.chunks[chunk_id] = newTerrains.map(
          (terrain) => terrain.id,
        );
        noteChunkTerrainGenerated(this.worldTerrain.terrains, chunk_id, newTerrains);
        const newBlocks = measurePerfSpan("terrain.generateBlocks", () =>
          this.generateChunkBlocks(chunkCoords),
        );
        if (this.onChunkGenerated) {
          this.onChunkGenerated(chunkCoords, newTerrains, newBlocks);
        }
        return newTerrains;
      });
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
