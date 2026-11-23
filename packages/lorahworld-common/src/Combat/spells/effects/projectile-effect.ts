// spells/effects/projectile-effect.ts
//
// A spell that launches projectiles along the caster's aim.
// Part of the `SpellEffect` union (`../SpellEffect.ts`).

import type { ProjectileImpact, ProjectileTypeId } from "../../ServerProjectileState";

/**
 * A spell that launches projectiles along the caster's aim: how they fly
 * and what they do on impact.
 */
export interface SpellProjectileConfig {
  readonly kind: "projectile";
  /** Which projectile this spell launches (picks the client-side model). */
  readonly projectile_type_id: ProjectileTypeId;
  /**
   * What each projectile does to the first entity it strikes — damage it
   * or heal it — and by how much for a caster whose governing stat is at
   * its base value.
   */
  readonly impact: ProjectileImpact;
  /** Flight speed in world units per second. */
  readonly speed: number;
  /** A projectile that hits nothing fizzles out after this long. */
  readonly lifetime_seconds: number;
  /** Collision radius of the projectile itself. */
  readonly hit_radius: number;
  /**
   * How many projectiles one cast looses (default 1): more are fanned
   * evenly across `spread_radians` of yaw, centred on the aim.
   */
  readonly count?: number;
  /** The whole width of a multi-projectile fan. */
  readonly spread_radians?: number;
  /**
   * Downward pull in units per second squared (default 0: dead straight),
   * so a heavy spell arcs like an arrow.
   */
  readonly gravity?: number;
  /**
   * How big the client draws the projectile type's model (default 1): an
   * ember is a small fireball, a meteor a huge one.
   */
  readonly scale?: number;
}
