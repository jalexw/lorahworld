import { z } from "zod";
import { createCombatEntityRefSchema } from "./CombatEntityRef";

export const projectileTypeIds = [
  "fireball",
  "waterball",
  "wind_gust",
  "rock_blast",
  "healing_orb",
] as const satisfies readonly string[];

export type ProjectileTypeId = (typeof projectileTypeIds)[number];

/**
 * What a projectile does to the first entity it strikes: wound it, or mend
 * it. Either way the projectile bursts on contact — a healing orb that
 * touches a mob heals the mob, so aim with care.
 */
export const projectileImpactSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("damage"),
      /** Damage dealt to the entity struck. */
      amount: z.number().nonnegative(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("heal"),
      /** Health restored to the entity struck, never past its maximum. */
      amount: z.number().nonnegative(),
    })
    .strict(),
]);

export type ProjectileImpact = z.infer<typeof projectileImpactSchema>;

/**
 * One projectile in flight in the server game state. Projectiles fly in a
 * straight line at constant velocity, so clients can extrapolate their
 * position exactly from the spawn event without per-tick updates.
 *
 * The impact (damage or healing, and how much) and hit radius are copied
 * onto the projectile when it is spawned (from the casting spell's
 * definition) rather than looked up as it flies, so the flight simulation
 * is the same for every spell — and so a projectile launched by something
 * other than a player's spell (an evil wizard's fireball) works unchanged:
 * the owner is whichever entity launched it, player or mob, and is the one
 * entity the projectile can never strike.
 */
export const serverProjectileStateSchema = z
  .object({
    projectile_id: z.string().uuid(),
    projectile_type_id: z.enum(projectileTypeIds),
    /** The entity (player or mob) that launched this projectile; immune to it. */
    owner: createCombatEntityRefSchema(z),
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
    /** What striking an entity does, and by how much. */
    impact: projectileImpactSchema,
    /** Collision radius of the projectile itself. */
    hit_radius: z.number().positive(),
    spawned_at_tick: z.number().nonnegative().int(),
    /** The projectile fizzles out at this server tick if it hits nothing. */
    expires_at_tick: z.number().nonnegative().int(),
  })
  .required({
    projectile_id: true,
    projectile_type_id: true,
    owner: true,
    position: true,
    velocity: true,
    impact: true,
    hit_radius: true,
    spawned_at_tick: true,
    expires_at_tick: true,
  })
  .strict();

export type ServerProjectileState = z.infer<typeof serverProjectileStateSchema>;
