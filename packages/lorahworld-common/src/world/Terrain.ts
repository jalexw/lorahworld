export const TERRAIN_TYPES = [
  "GRASS",
  "OCEAN",
] as const satisfies readonly string[];
import type { z as zod } from "zod";

export type TerrainType = (typeof TERRAIN_TYPES)[number];

export function isValidTerrainTypeId(val: string): val is TerrainType {
  if (typeof val !== "string") return false;
  return (
    TERRAIN_TYPES satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createTerrainTypeIdSchema(z: typeof zod) {
  return z.string().refine(isValidTerrainTypeId);
}

export function createFlatTerrainDefinitionSchema(z: typeof zod) {
  const positionSchema = z.tuple([z.number(), z.number(), z.number()]);
  return z
    .object({
      type: z.literal("terrain"),
      geometry_type: z.literal("flat"),
      terrain_type: createTerrainTypeIdSchema(z),
      id: z.string().uuid(),
      width: z.number().nonnegative(),
      length: z.number().nonnegative(),
      origin: positionSchema,
      initial: z.boolean().describe(""),
    })
    .required({
      type: true,
      geometry_type: true,
      terrain_type: true,
      id: true,
      width: true,
      length: true,
      origin: true,
    })
    .strict();
}

export function createTerrainDefinitionSchema(z: typeof zod) {
  return createFlatTerrainDefinitionSchema(z);
}

export type TerrainDefinition = zod.infer<
  ReturnType<typeof createTerrainDefinitionSchema>
>;

export function createOnLoadTerrainEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("onLoadTerrain"),
      terrain: createTerrainDefinitionSchema(z).array().readonly(),
    })
    .required({
      type: true,
      terrain: true,
    })
    .strict();
}

export type OnLoadTerrainEvent = zod.infer<
  ReturnType<typeof createOnLoadTerrainEventSchema>
>;

export function createQueryTerrainRequestSchema(z: typeof zod) {
  const chunkCoords = z.tuple([z.number().int(), z.number().int()]);
  return z
    .object({
      type: z.literal("queryTerrain"),
      ranges: z
        .object({
          min: chunkCoords,
          max: chunkCoords,
        })
        .required({ min: true, max: true })
        .strict()
        .refine(
          (range) =>
            range.min[0] <= range.max[0] && range.min[1] <= range.max[1],
          "Coordinates for minimum of range must be lower than coordinates for max of range!",
        )
        .array()
        .nonempty()
        .readonly(),
    })
    .required({
      type: true,
      ranges: true,
    })
    .strict();
}

export type QueryTerrainRequest = zod.infer<
  ReturnType<typeof createQueryTerrainRequestSchema>
>;
