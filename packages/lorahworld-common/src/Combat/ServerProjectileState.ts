import { z } from "zod";
import { createCombatEntityRefSchema } from "./CombatEntityRef";
import { skillTreeIds } from "@/SkillTrees/SkillTreeId";
import { itemTypeIds } from "@/Inventory/ItemTypeId";
import { statusEffectIds } from "@/StatusEffects/StatusEffectId";

export const projectileTypeIds = [
  "fireball",
  "waterball",
  "wind_gust",
  "rock_blast",
  "healing_orb",
  "arrow",
  "zoltraak",
  "ice_shard",
  "boon_orb",
  "sorganeil",
  "light_arrow",
  "life_drain",
  "falling_star",
] as const satisfies readonly string[];

export type ProjectileTypeId = (typeof projectileTypeIds)[number];

/**
 * A status effect a projectile lays on what it strikes (see
 * `@/StatusEffects`), its duration already stretched by the caster's
 * skills.
 */
export const projectileStatusGrantSchema = z
  .object({
    effect_id: z.enum(statusEffectIds),
    duration_seconds: z.number().positive(),
    magnitude: z.number().nonnegative().optional(),
  })
  .strict();

/**
 * What a projectile does to the first entity it strikes: wound it (and
 * perhaps lay debuffs on a mob — chill it, bind it), mend it, or lay buffs
 * on a player. A wounding or mending projectile bursts on the first entity
 * it touches — a healing orb that touches a mob heals the mob, so aim with
 * care; a buffing one passes through mobs to the first player.
 */
export const projectileImpactSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("damage"),
      /** Damage dealt to the entity struck. */
      amount: z.number().nonnegative(),
      /** Debuffs laid on a mob struck (players are only wounded). */
      effects: z.array(projectileStatusGrantSchema).max(4).optional(),
      /**
       * The share of the damage it deals that flows back to its owner as
       * healing (a life drain); omitted: none.
       */
      drain: z.number().positive().max(1).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("heal"),
      /** Health restored to the entity struck, never past its maximum. */
      amount: z.number().nonnegative(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("buff"),
      /** Buffs laid on the player struck (it flies through mobs). */
      effects: z.array(projectileStatusGrantSchema).min(1).max(4),
    })
    .strict(),
]);

export type ProjectileImpact = z.infer<typeof projectileImpactSchema>;

/**
 * One projectile in flight in the server game state. Projectiles fly in a
 * straight line at constant velocity — bent into an arc by their `gravity`,
 * if they have any (an arrow) — so clients can extrapolate their position
 * exactly from the spawn event without per-tick updates (see
 * `projectile-flight.ts`).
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
    /**
     * Downward acceleration in world units per second squared; absent (or
     * 0) for projectiles that fly dead straight, like the spells' orbs.
     */
    gravity: z.number().nonnegative().optional(),
    /**
     * How big the client draws its type's model; absent (or 1) for the
     * type's own size (an ember volley's embers are small fireballs).
     */
    scale: z.number().positive().optional(),
    /**
     * The skill tree its owner trains with it (an arrow trains archery, a
     * fireball fire magic): the experience of a hit on a mob, or — for a
     * healing projectile — of the health it restores to a player, goes to
     * the owning player.
     */
    skill_tree_id: z.enum(skillTreeIds).optional(),
    /**
     * The item it leaves lying where it strikes the ground, for anyone to
     * pick up — a missed arrow is not lost. Striking an entity spends it.
     */
    drop_item_type_id: z.enum(itemTypeIds).optional(),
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

/** The damage or healing an impact carries (0 for a buff, which carries none). */
export function getProjectileImpactAmount(impact: ProjectileImpact): number {
  return impact.kind === "buff" ? 0 : impact.amount;
}
