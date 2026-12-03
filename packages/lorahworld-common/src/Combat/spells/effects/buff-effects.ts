// spells/effects/buff-effects.ts
//
// Spells that lay status effects on the caster, or on a party.
// Part of the `SpellEffect` union (`../SpellEffect.ts`).

import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";

/**
 * A spell that lays status effects on the caster alone (see
 * `@/StatusEffects`): a barrier, stoneskin, haste. Recasting one already
 * on refreshes it.
 */
export interface SpellSelfBuffConfig {
  readonly kind: "self_buff";
  readonly effects: readonly IStatusEffectGrant[];
}

/**
 * A spell that lays status effects on the caster and every living member
 * of their party (see @/Parties) within `radius` of them — a whole party
 * walks on water, or is quickened, at once.
 */
export interface SpellAuraBuffConfig {
  readonly kind: "aura_buff";
  readonly radius: number;
  readonly effects: readonly IStatusEffectGrant[];
}
