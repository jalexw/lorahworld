import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import type { IChunkTerrainGenerator } from "./IChunkTerrainGenerator";
import FlatTerrainGenerator from "./flat-terrain-generator";
import HillsTerrainGenerator from "./hills-terrain-generator";
import BiomesTerrainGenerator, {
  BIOMES_TERRAIN_GENERATOR_ID,
} from "./biomes-terrain-generator";

export const DEFAULT_TERRAIN_GENERATOR_ID: TerrainGeneratorId =
  BIOMES_TERRAIN_GENERATOR_ID;

const TERRAIN_GENERATORS: ReadonlyMap<TerrainGeneratorId, IChunkTerrainGenerator> =
  new Map<TerrainGeneratorId, IChunkTerrainGenerator>(
    [FlatTerrainGenerator, HillsTerrainGenerator, BiomesTerrainGenerator].map(
      (generator): [TerrainGeneratorId, IChunkTerrainGenerator] => [
        generator.id,
        generator,
      ],
    ),
  );

export function listTerrainGeneratorIds(): readonly TerrainGeneratorId[] {
  return [...TERRAIN_GENERATORS.keys()];
}

/** Every registered terrain generator, in registration order. */
export function listTerrainGenerators(): readonly IChunkTerrainGenerator[] {
  return [...TERRAIN_GENERATORS.values()];
}

export function isKnownTerrainGeneratorId(
  id: string,
): id is TerrainGeneratorId {
  return TERRAIN_GENERATORS.has(id);
}

/**
 * Look up a terrain generator implementation by id; falls back to the default
 * generator when no id is given.
 */
export function resolveTerrainGenerator(
  id?: TerrainGeneratorId | undefined,
): IChunkTerrainGenerator {
  const generator_id = id ?? DEFAULT_TERRAIN_GENERATOR_ID;
  const generator = TERRAIN_GENERATORS.get(generator_id);
  if (!generator) {
    throw new Error(
      `Unknown terrain generator: '${generator_id}'! Known generators: ${listTerrainGeneratorIds().join(", ")}`,
    );
  }
  return generator;
}
