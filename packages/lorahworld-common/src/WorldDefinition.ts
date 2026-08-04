import type { z as zod } from "zod";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";

export const MAX_WORLD_ID_LENGTH: number = 32 as const;
export const MAX_WORLD_NAME_LENGTH: number = 32 as const;

export function createWorldIdSchema(z: typeof zod) {
  return z.string()
    .min(1, "World ID must be at least 1 character long.")
    .max(MAX_WORLD_ID_LENGTH, `World ID must not exceed ${MAX_WORLD_ID_LENGTH} characters.`);
}

export type WorldId = zod.infer<ReturnType<typeof createWorldIdSchema>>;

export function createWorldNameSchema(z: typeof zod) {
  return z.string()
    .min(1, "World name must be at least 1 character long.")
    .max(MAX_WORLD_NAME_LENGTH, `World name must not exceed ${MAX_WORLD_NAME_LENGTH} characters.`);
}

export function createWorldDefinitionSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("world-definition"),
      id: createWorldIdSchema(z),
      name: createWorldNameSchema(z),
      terrain_generator: createTerrainGeneratorIdSchema(z),
      time_epoch_ms: z
        .number()
        .nonnegative()
        .describe(
          "Unix timestamp (ms) the world's clock started at; world time is real time elapsed since this epoch.",
        )
    })
    .required({
      type: true,
      id: true,
      name: true,
      terrain_generator: true,
      time_epoch_ms: true
    })
    .strict();
}

export type WorldDefinition = zod.infer<ReturnType<typeof createWorldDefinitionSchema>>;

export const DEFAULT_WORLD_ID = "lorahworld" as const;
