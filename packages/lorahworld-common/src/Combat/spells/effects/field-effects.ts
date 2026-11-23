// spells/effects/field-effects.ts
//
// Spells that play out over the ground for a while: a lingering zone that pulses, or projectiles called down out of the sky.
// Part of the `SpellEffect` union (`../SpellEffect.ts`).

import type { ProjectileImpact, ProjectileTypeId } from "../../ServerProjectileState";
import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";

/**
 * A lingering zone: a circle of `radius` laid where the caster aims
 * (`target: "aim"`, within `range`, as an area strike finds its point) or at
 * their feet (`target: "caster"`) that pulses every `pulse_seconds` for
 * `duration_seconds` — the first pulse at once —, each pulse wounding every
 * mob inside (`damage`, and the debuffs) and/or mending every living player
 * inside (`heal`). The numbers are the caster's, fixed when it is laid; the
 * zone outlasts the caster leaving or falling.
 */
export interface SpellZoneConfig {
  readonly kind: "zone";
  readonly target: "aim" | "caster";
  /** How far along the aim the zone can be laid (0 for one at the caster). */
  readonly range: number;
  readonly radius: number;
  readonly duration_seconds: number;
  readonly pulse_seconds: number;
  /** Damage to each mob inside per pulse, for a caster whose governing stat is at its base value. */
  readonly damage?: number;
  /** Debuffs laid on every mob inside per pulse. */
  readonly effects?: readonly IStatusEffectGrant[];
  /** Health restored to each living player inside per pulse, for a caster whose governing stat is at its base value. */
  readonly heal?: number;
}

/**
 * Projectiles called down out of the sky over where the caster aims
 * (within `range`, as an area strike finds its point): `count` of them,
 * each dropped from `height` (plus up to `stagger_height` more, so they
 * land one after another rather than all at once) above a spot scattered
 * within `radius` of the point, falling at `speed` — each the `projectile`
 * type with the `impact` and `hit_radius` given, wounding the first mob it
 * meets or bursting on the ground.
 */
export interface SpellSkyBarrageConfig {
  readonly kind: "sky_barrage";
  readonly range: number;
  readonly radius: number;
  readonly count: number;
  readonly height: number;
  readonly stagger_height: number;
  readonly projectile_type_id: ProjectileTypeId;
  readonly impact: ProjectileImpact;
  readonly speed: number;
  readonly hit_radius: number;
  /** How big the client draws each projectile (default 1). */
  readonly scale?: number;
}
