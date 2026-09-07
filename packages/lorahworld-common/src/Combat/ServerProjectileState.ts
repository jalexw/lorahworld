import { z } from "zod";

export const projectileTypeIds = [
  "fireball",
  "waterball",
  "wind_gust",
  "rock_blast",
] as const satisfies readonly string[];

export type ProjectileTypeId = (typeof projectileTypeIds)[number];

/**
 * One projectile in flight in the server game state. Projectiles fly in a
 * straight line at constant velocity, so clients can extrapolate their
 * position exactly from the spawn event without per-tick updates.
 *
 * Damage and hit radius are copied onto the projectile when it is spawned
 * (from the casting spell's definition) rather than looked up as it flies,
 * so the flight simulation is the same for every spell — and so a projectile
 * launched by something other than a spell would work unchanged.
 */
export const serverProjectileStateSchema = z
  .object({
    projectile_id: z.string().uuid(),
    projectile_type_id: z.enum(projectileTypeIds),
    /** The player who cast this projectile (immune to it). */
    owner_uid: z.string().uuid(),
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
    /** Damage dealt to the first entity this projectile strikes. */
    damage: z.number().nonnegative(),
    /** Collision radius of the projectile itself. */
    hit_radius: z.number().positive(),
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
    damage: true,
    hit_radius: true,
    spawned_at_tick: true,
    expires_at_tick: true,
  })
  .strict();

export type ServerProjectileState = z.infer<typeof serverProjectileStateSchema>;
