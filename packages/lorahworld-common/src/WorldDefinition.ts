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

/**
 * The last time a world's clock was manually set by an admin (the `setTime`
 * command). Recorded instead of rewriting the world's original time epoch, so
 * a world always knows both when its clock started and when it was last
 * overridden. See `resolveWorldTimeEpochMs` in `WorldTime.ts`.
 */
export function createWorldTimeOverrideSchema(z: typeof zod) {
  return z
    .object({
      phase: z
        .number()
        .min(0)
        .max(1)
        .describe(
          "Daylight cycle phase the world's time was set to (0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight).",
        ),
      applied_at_ms: z
        .number()
        .nonnegative()
        .describe("Unix timestamp (ms) the override was applied at."),
      applied_by_uid: z
        .string()
        .min(1)
        .nullable()
        .describe("uid of the admin that applied the override, when known."),
    })
    .required({
      phase: true,
      applied_at_ms: true,
      applied_by_uid: true,
    })
    .strict();
}

export type WorldTimeOverride = zod.infer<
  ReturnType<typeof createWorldTimeOverrideSchema>
>;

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
        ),
      created_at_ms: z
        .number()
        .nonnegative()
        .describe("Unix timestamp (ms) the world was created at."),
      time_override: createWorldTimeOverrideSchema(z)
        .nullable()
        .describe(
          "The last manual override of this world's clock, or null if its time has never been set.",
        )
    })
    .required({
      type: true,
      id: true,
      name: true,
      terrain_generator: true,
      time_epoch_ms: true,
      created_at_ms: true,
      time_override: true
    })
    .strict();
}

export type WorldDefinition = zod.infer<ReturnType<typeof createWorldDefinitionSchema>>;

export const DEFAULT_WORLD_ID = "lorahworld" as const;
