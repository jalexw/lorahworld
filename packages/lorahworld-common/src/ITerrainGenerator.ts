import type { z as zod } from "zod";

export const MAX_TERRAIN_GENERATOR_ID_LENGTH: number = 32 as const;

export function createTerrainGeneratorIdSchema(z: typeof zod) {
  return z
    .string()
    .base64url()
    .max(
      MAX_TERRAIN_GENERATOR_ID_LENGTH,
      `Terrain generator ID length must not exceed ${MAX_TERRAIN_GENERATOR_ID_LENGTH} characters.`,
    );
}

export type TerrainGeneratorId = zod.infer<
  ReturnType<typeof createTerrainGeneratorIdSchema>
>;

// The chunk-based terrain generator interface lives in
// "@/ChunkTerrainGenerator" (see IChunkTerrainGenerator); worlds reference a
// generator implementation by its TerrainGeneratorId.
export type {
  IChunkTerrainGenerator,
  IGenerateChunkTerrainContext,
} from "@/ChunkTerrainGenerator/IChunkTerrainGenerator";
