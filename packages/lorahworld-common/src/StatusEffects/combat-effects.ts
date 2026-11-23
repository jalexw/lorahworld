// combat-effects.ts
//
// What status effects do where the server resolves combat: the hits a
// player takes (a barrier soaks them up, stoneskin softens them), the hits
// they deal (empowered), their mana (clarity), whether monsters sense them
// (concealed), whether they can drown (water breathing) — and how a mob is held (bound) or slowed (chilled, mired). Pure
// functions of an entity's effect list, read by `GameState/simulation/`.

import type { IStatusEffectGrant } from "./StatusEffectGrant";
import {
  getStatusEffectMagnitude,
  hasStatusEffect,
  setStatusEffectMagnitude,
  removeStatusEffect,
} from "./status-effect-instances";
import type {
  TStatusEffectReadings,
  StatusEffectInstance,
  StatusEffectList,
} from "./StatusEffectInstance";

/** However stony the skin, a hit still lands at least this share. */
export const MIN_STATUS_DAMAGE_TAKEN_MULTIPLIER = 0.2 as const satisfies number;

/** Scales the damage a player deals (empowered). */
export function getOutgoingDamageMultiplier(list: TStatusEffectReadings): number {
  return 1 + getStatusEffectMagnitude(list, "empowered");
}

/** Scales the damage a player takes (stoneskin), before any barrier. */
export function getStatusDamageTakenMultiplier(list: TStatusEffectReadings): number {
  return Math.max(
    MIN_STATUS_DAMAGE_TAKEN_MULTIPLIER,
    1 - getStatusEffectMagnitude(list, "stoneskin"),
  );
}

/** Scales a player's mana regeneration (clarity). */
export function getManaRegenMultiplier(list: TStatusEffectReadings): number {
  return 1 + getStatusEffectMagnitude(list, "clarity");
}

/**
 * Whether a player breathes water (water breathing): their breath never
 * runs short under water, so they cannot drown (`apply-drowning.ts`).
 */
export function breathesWater(list: TStatusEffectReadings): boolean {
  return hasStatusEffect(list, "water_breathing");
}

/** Whether monsters cannot sense a player (concealed). */
export function isConcealed(list: TStatusEffectReadings): boolean {
  return hasStatusEffect(list, "concealed");
}

/** What a barrier makes of one hit: what still gets through, and the barrier left. */
export interface IBarrierAbsorption {
  /** Damage the barrier soaked up. */
  absorbed: number;
  /** Damage that gets through to the player's health. */
  remaining: number;
  /** The effect list with the barrier worn down (gone once it breaks). */
  effects: StatusEffectInstance[] | undefined;
}

/** Soak a hit into the player's barrier, if they have one. */
export function absorbWithBarrier(list: StatusEffectList, damage: number): IBarrierAbsorption {
  const pool: number = getStatusEffectMagnitude(list, "barrier");
  if (!(pool > 0) || !(damage > 0)) {
    return { absorbed: 0, remaining: Math.max(0, damage), effects: list ? [...list] : undefined };
  }
  const absorbed: number = Math.min(pool, damage);
  const left: number = pool - absorbed;
  return {
    absorbed,
    remaining: damage - absorbed,
    effects:
      left > 1e-6
        ? setStatusEffectMagnitude(list, "barrier", left)
        : removeStatusEffect(list, "barrier"),
  };
}

/**
 * What a flame ward does to a mob that strikes its wearer in melee: the
 * damage it returns (0 without a ward), and the burn it leaves.
 */
export function getFlameWardRetaliation(list: TStatusEffectReadings): number {
  return getStatusEffectMagnitude(list, "flame_ward");
}

/** The burn a flame ward leaves on a mob that strikes its wearer. */
export const FLAME_WARD_BURN = {
  effect_id: "burning",
  duration_seconds: 3,
  magnitude: 4,
} as const satisfies IStatusEffectGrant;

/** Whether a mob is held fast (bound): no moving, attacking or fleeing. */
export function isMobBound(list: TStatusEffectReadings): boolean {
  return hasStatusEffect(list, "bound");
}

/**
 * Scales how fast a mob moves: 0 while bound, slower while chilled or
 * mired — the two compound, a mob both frozen and bogged down slowed by
 * each in turn.
 */
export function getMobMovementMultiplier(list: TStatusEffectReadings): number {
  if (isMobBound(list)) {
    return 0;
  }
  const chill: number = Math.max(0, 1 - getStatusEffectMagnitude(list, "chilled"));
  const mire: number = Math.max(0, 1 - getStatusEffectMagnitude(list, "mired"));
  return chill * mire;
}
