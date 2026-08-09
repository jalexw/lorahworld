import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";

/**
 * A projectile stopped existing — it hit terrain or an entity ("hit"), or
 * flew its full lifetime without hitting anything ("expired"). Clients
 * remove the projectile and may play an impact effect at the given position.
 */
export function createAnnounceProjectileRemovedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("projectileRemoved"),
      world: createWorldIdSchema(z),
      projectile_id: z.string().uuid(),
      position: z.tuple([z.number(), z.number(), z.number()]),
      reason: z.enum(["hit", "expired"]),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      projectile_id: true,
      position: true,
      reason: true,
      server_tick: true,
    })
    .strict();
}

export type AnnounceProjectileRemovedEvent = zod.infer<
  ReturnType<typeof createAnnounceProjectileRemovedEventSchema>
>;
