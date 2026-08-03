import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";

export function createAnnouncePlayerSpawnedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerSpawned"),
      uid: z.string().uuid(),
      world: createWorldIdSchema(z),
      spawn_location: z.tuple([z.number(), z.number(), z.number()]),
      spawn_time: z.number().nonnegative().int(),
      spawn_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      world: true,
      spawn_location: true,
      spawn_time: true,
      spawn_timestamp: true,
    })
    .strict();
}

export type AnnouncePlayerSpawnedEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerSpawnedEventSchema>
>;
