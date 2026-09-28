import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { projectileTypeIds } from "@/Combat/ServerProjectileState";
import { createCombatEntityRefSchema } from "@/Combat/CombatEntityRef";

/**
 * A projectile started flying. Projectiles travel in a straight line at
 * constant velocity (arcing down under their `gravity`, if they have any),
 * so clients render them by extrapolating from this one event (see
 * `Combat/projectile-flight.ts`, from the elapsed time since
 * server_timestamp) until a projectileRemoved event arrives.
 */
export function createAnnounceProjectileSpawnedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("projectileSpawned"),
      world: createWorldIdSchema(z),
      projectile_id: z.string().uuid(),
      projectile_type_id: z.enum(projectileTypeIds),
      /** Who launched it: a player casting a spell, or a mob's ranged attack. */
      owner: createCombatEntityRefSchema(z),
      position: z.tuple([z.number(), z.number(), z.number()]),
      velocity: z.tuple([z.number(), z.number(), z.number()]),
      /** Downward acceleration (units/s²); absent for straight flight. */
      gravity: z.number().nonnegative().optional(),
      /** How big to draw the type's model; absent for its own size. */
      scale: z.number().positive().optional(),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      world: true,
      projectile_id: true,
      projectile_type_id: true,
      owner: true,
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
