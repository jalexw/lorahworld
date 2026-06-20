import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";

export function createQueryTerrainRequestSchema(z: typeof zod) {
  const chunkCoords = z.tuple([z.number().int(), z.number().int()]);
  return z
    .object({
      type: z.literal("queryTerrain"),
      world: createWorldIdSchema(z),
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
      world: true,
      ranges: true,
    })
    .strict();
}

export type QueryTerrainRequest = zod.infer<
  ReturnType<typeof createQueryTerrainRequestSchema>
>;
