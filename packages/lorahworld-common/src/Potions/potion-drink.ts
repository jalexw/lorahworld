// potion-drink.ts
//
// What drinking a potion does, as data: the status effects it lays (their
// durations stretched by the drinker's alchemy), the health it restores
// over a moment and the mana it restores at once (both scaled by their
// potency) — and whether a draught would be wasted. Pure; the server
// applies it (`GameState/simulation/apply-drink-potion.ts`), the client's
// controls ask the same question before sending a sip.

import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";
import type { IPotionDefinition, IPotionHeal } from "./PotionDefinition";
import { NEUTRAL_ALCHEMY_MODIFIERS, type IAlchemyModifiers } from "./alchemy-modifiers";

export interface IPotionDrink {
  /** The effects to lay, as brewed. */
  effects: readonly IStatusEffectGrant[];
  /** What their durations are stretched by. */
  duration_multiplier: number;
  /** Health to restore over a moment, or null. */
  heal: IPotionHeal | null;
  /** Mana restored at once (0 for none). */
  mana: number;
}

/** What a potion does to whoever drinks it, given their alchemy. */
export function resolvePotionDrink(
  potion: IPotionDefinition,
  modifiers: Readonly<IAlchemyModifiers> = NEUTRAL_ALCHEMY_MODIFIERS,
): IPotionDrink {
  return {
    effects: potion.effects,
    duration_multiplier: modifiers.duration_multiplier,
    heal: potion.heal
      ? {
          amount: potion.heal.amount * modifiers.potency_multiplier,
          duration_seconds: potion.heal.duration_seconds,
        }
      : null,
    mana: (potion.restore_mana ?? 0) * modifiers.potency_multiplier,
  };
}

/** The vitals a draught could restore. */
export interface IPotionDrinkerVitals {
  health: number;
  max_health: number;
  mana: number;
  max_mana: number;
}

/**
 * Whether drinking would do nothing, so the potion is kept: one that lays
 * no status effect and has nothing to restore — a healing draught at full
 * health, a mana draught at full mana. A potion with an effect is always
 * worth drinking (a second refreshes the first).
 */
export function isPotionDrinkPointless(
  potion: IPotionDefinition,
  vitals: IPotionDrinkerVitals,
): boolean {
  if (potion.effects.length > 0) {
    return false;
  }
  const heals: boolean = (potion.heal?.amount ?? 0) > 0 && vitals.health < vitals.max_health;
  const restores: boolean = (potion.restore_mana ?? 0) > 0 && vitals.mana < vitals.max_mana;
  return !heals && !restores;
}
