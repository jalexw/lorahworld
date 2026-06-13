import type { z as zod } from "zod";
import { TerrainDefinition } from "./Terrain";


export const MAX_TERRAIN_GENERATOR_ID_LENGTH: number = 32 as const;

export function createTerrainGeneratorIdSchema(z: typeof zod) {
  return z.string().base64url().max(MAX_TERRAIN_GENERATOR_ID_LENGTH, `Terrain generator ID length must not exceed ${MAX_TERRAIN_GENERATOR_ID_LENGTH} characters.`)
}

export type TerrainGeneratorId = zod.infer<ReturnType<typeof createTerrainGeneratorIdSchema>>;

export interface IGenerateTerrainOpts {
  terrain_generator: TerrainGeneratorId;
}

export interface ITerrainGenerator {
  id: TerrainGeneratorId;
  generateTerrain: (opts: IGenerateTerrainOpts) => Promise<TerrainDefinition>
}
