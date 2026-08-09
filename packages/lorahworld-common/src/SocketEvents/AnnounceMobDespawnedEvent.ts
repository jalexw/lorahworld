import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { mobTypeIds } from "@/Combat/MobType";

/**
 * A mob left the world — killed ("died") or culled by the server
 * ("despawned"). Clients remove the mob and may play a death effect at the
 * given position.
 */
export function createAnnounceMobDespawnedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("mobDespawned"),
      world: createWorldIdSchema(z),
      mob_id: z.string().uuid(),
      mob_type_id: z.enum(mobTypeIds),
      position: z.tuple([z.number(), z.number(), z.number()]),
      reason: z.enum(["died", "despawned"]),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      mob_id: true,
      mob_type_id: true,
      position: true,
      reason: true,
      server_tick: true,
    })
    .strict();
}

export type AnnounceMobDespawnedEvent = zod.infer<
  ReturnType<typeof createAnnounceMobDespawnedEventSchema>
>;
