import type { z as zod } from "zod"
import { createUsernameSchema } from "@/player";
import { createWorldIdSchema } from "@/WorldDefinition";

export function createAnnouncePlayerSpawnScheduledEventSchema(z: typeof zod) {
  const positionSchema = z.tuple([z.number(), z.number(), z.number()]);

  return z
    .object({
      type: z.literal("playerSpawnScheduled"),
      username: createUsernameSchema(z),
      world: createWorldIdSchema(z),
      spawn_location: positionSchema,
      spawn_time: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      username: true,
      world: true,
      spawn_location: true,
      spawn_time: true,
    })
    .strict();
}

export type AnnouncePlayerSpawnScheduledEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerSpawnScheduledEventSchema>
>;
