import type { z as zod } from "zod";
import { createUsernameSchema } from "@/player";
import { createWorldIdSchema } from "@/WorldDefinition";

export function createAnnouncePlayerSpawnedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerSpawned"),
      username: createUsernameSchema(z),
      world: createWorldIdSchema(z),
      spawn_location: z.tuple([z.number(), z.number(), z.number()]),
      spawn_time: z.number().nonnegative().int(),
      spawn_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      username: true,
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
