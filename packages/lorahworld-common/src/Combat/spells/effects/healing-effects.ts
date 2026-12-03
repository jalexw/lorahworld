// spells/effects/healing-effects.ts
//
// Spells that mend: the caster at once or over time, or a party over time.
// Part of the `SpellEffect` union (`../SpellEffect.ts`).

/**
 * A spell that restores the caster's own health the moment it is cast. It
 * cannot be cast at full health (the mana is kept), and healing past the
 * maximum is forfeited.
 */
export interface SpellSelfHealConfig {
  readonly kind: "self_heal";
  /** Health restored for a caster whose governing stat is at its base value. */
  readonly heal_amount: number;
}

/**
 * A spell that starts mending the caster over time — the same health
 * regeneration effect food starts, stacking with it — rather than at once.
 * Like a self-heal it cannot be cast at full health.
 */
export interface SpellSelfRegenConfig {
  readonly kind: "self_regen";
  /** Health restored in all, for a caster whose governing stat is at its base value. */
  readonly heal_amount: number;
  /** How long the healing takes to pay out. */
  readonly duration_seconds: number;
}

/**
 * A spell that starts mending the caster and every living member of their
 * party (see @/Parties) within `radius` of them over time (the health regeneration food starts,
 * stacking with it). Cannot be cast when nobody in reach is hurt.
 */
export interface SpellAuraHealConfig {
  readonly kind: "aura_heal";
  readonly radius: number;
  /** Health restored to each, in all, for a caster whose governing stat is at its base value. */
  readonly heal_amount: number;
  readonly duration_seconds: number;
}
