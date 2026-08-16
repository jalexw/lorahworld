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

/**
 * A terrain query after the server's socket layer has authenticated it: the
 * uid is stamped from the socket's world association (never trusted from the
 * client) and is_admin is resolved from the admin store on the main thread.
 * The game loop uses both to answer the query to the requesting player only,
 * and to enforce the query distance cap (admins may query anywhere).
 */
export type StampedQueryTerrainRequest = QueryTerrainRequest & {
  uid: string;
  is_admin: boolean;
};
