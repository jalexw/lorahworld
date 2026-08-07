import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { projectileTypeIds } from "@/Combat/ServerProjectileState";

/**
 * A projectile started flying. Projectiles travel in a straight line at
 * constant velocity, so clients render them by extrapolating from this one
 * event (position + velocity × elapsed time since server_timestamp) until a
 * projectileRemoved event arrives.
 */
export function createAnnounceProjectileSpawnedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("projectileSpawned"),
      world: createWorldIdSchema(z),
      projectile_id: z.string().uuid(),
      projectile_type_id: z.enum(projectileTypeIds),
      owner_uid: z.string().uuid(),
      position: z.tuple([z.number(), z.number(), z.number()]),
      velocity: z.tuple([z.number(), z.number(), z.number()]),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      world: true,
      projectile_id: true,
      projectile_type_id: true,
      owner_uid: true,
      position: true,
      velocity: true,
      server_tick: true,
      server_timestamp: true,
    })
    .strict();
}

export type AnnounceProjectileSpawnedEvent = zod.infer<
  ReturnType<typeof createAnnounceProjectileSpawnedEventSchema>
>;
