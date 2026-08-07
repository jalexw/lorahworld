import { z } from "zod";

export const projectileTypeIds = ["fireball"] as const satisfies readonly string[];

export type ProjectileTypeId = (typeof projectileTypeIds)[number];

/**
 * One projectile in flight in the server game state. Projectiles fly in a
 * straight line at constant velocity, so clients can extrapolate their
 * position exactly from the spawn event without per-tick updates.
 */
export const serverProjectileStateSchema = z
  .object({
    projectile_id: z.string().uuid(),
    projectile_type_id: z.enum(projectileTypeIds),
    /** The player who cast this projectile (immune to it). */
    owner_uid: z.string().uuid(),
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
    spawned_at_tick: z.number().nonnegative().int(),
    /** The projectile fizzles out at this server tick if it hits nothing. */
    expires_at_tick: z.number().nonnegative().int(),
  })
  .required({
    projectile_id: true,
    projectile_type_id: true,
    owner_uid: true,
    position: true,
    velocity: true,
    spawned_at_tick: true,
    expires_at_tick: true,
  })
  .strict();

export type ServerProjectileState = z.infer<typeof serverProjectileStateSchema>;
