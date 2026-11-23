// spells/effects/strike-effects.ts
//
// Spells that strike mobs at once: round a point, leaping from one to the next, or in a cone in front of the caster.
// Part of the `SpellEffect` union (`../SpellEffect.ts`).

import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";

/**
 * A spell that strikes every mob within `radius` of a point at once: where
 * the caster's aim first meets a mob, a wall or the ground within `range`
 * (`target: "aim"` — lightning called down, hellfire summoned), or the
 * caster's own feet (`target: "caster"` — a quake, a nova of frost). It
 * wounds mobs only, never players, and may lay debuffs on everything it
 * strikes.
 */
export interface SpellAreaStrikeConfig {
  readonly kind: "area_strike";
  readonly target: "aim" | "caster";
  /** How far along the aim the strike can land (0 for one at the caster). */
  readonly range: number;
  readonly radius: number;
  /** Damage to each mob struck, for a caster whose governing stat is at its base value. */
  readonly damage: number;
  /** Debuffs laid on every mob struck. */
  readonly effects?: readonly IStatusEffectGrant[];
  /**
   * How many blocks every mob struck (that survives) is thrown back from
   * the point, through the world as it walks — stopped by a wall. Omitted:
   * none.
   */
  readonly knockback?: number;
  /**
   * How many blocks every mob struck (that survives) is dragged in towards
   * the point — never past it — through the world as it walks (a gravity
   * well). Omitted: none. A strike pulls or throws back, never both.
   */
  readonly pull?: number;
}

/**
 * A bolt that leaps from mob to mob: it strikes the first mob along the
 * caster's aim within `range` (forgiving of a near miss), then jumps to the
 * nearest mob it has not struck within `jump_radius` of the last — in
 * sight of it — up to `jumps` times, each hit `falloff` times the one
 * before. Mobs only. Cannot be cast with no mob along the aim (the mana is
 * kept).
 */
export interface SpellChainStrikeConfig {
  readonly kind: "chain_strike";
  readonly range: number;
  /** Damage to the first mob, for a caster whose governing stat is at its base value. */
  readonly damage: number;
  /** How many more mobs the bolt can leap to after the first. */
  readonly jumps: number;
  readonly jump_radius: number;
  /** Each leap's damage as a share of the hit before it. */
  readonly falloff: number;
  /** Debuffs laid on every mob struck. */
  readonly effects?: readonly IStatusEffectGrant[];
}

/**
 * A breath or a wave: every mob in a cone opening out from the caster's
 * chest along their aim — within `range`, no more than `half_angle_radians`
 * off the aim (a mob's own size forgiving the edge), and in plain sight of
 * the caster (a wall shelters what is behind it) — takes the damage and the
 * debuffs, and, with `knockback`, is thrown back away from the caster.
 * Mobs only. Like a swing, a breath is loosed (and paid for) whether or
 * not anything stands in it.
 */
export interface SpellConeStrikeConfig {
  readonly kind: "cone_strike";
  readonly range: number;
  /** Half the cone's width: how far off the aim, either way, it still reaches. */
  readonly half_angle_radians: number;
  /** Damage to each mob struck, for a caster whose governing stat is at its base value. */
  readonly damage: number;
  /** Debuffs laid on every mob struck. */
  readonly effects?: readonly IStatusEffectGrant[];
  /** How many blocks every mob struck (that survives) is thrown back from the caster. */
  readonly knockback?: number;
}
