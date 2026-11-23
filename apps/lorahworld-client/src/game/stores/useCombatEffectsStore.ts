"use client";

import { create } from "zustand";

export type CombatEffectKind =
  | "fireball_impact"
  | "waterball_impact"
  | "wind_gust_impact"
  | "rock_blast_impact"
  | "healing_orb_impact"
  | "arrow_impact"
  | "zoltraak_impact"
  | "sorganeil_impact"
  | "light_arrow_impact"
  | "ice_shard_impact"
  | "boon_orb_impact"
  | "life_drain_impact"
  | "falling_star_impact"
  | "heal_glow"
  | "mob_death";

/** A short-lived visual effect playing at a fixed spot in the world. */
export interface CombatEffect {
  effect_id: string;
  kind: CombatEffectKind;
  position: [number, number, number];
  /** performance.now() when the effect started playing. */
  started_at_ms: number;
}

export interface ICombatEffectsStore {
  effects: readonly CombatEffect[];
  spawnEffect: (kind: CombatEffectKind, position: [number, number, number]) => void;
  clearEffect: (effect_id: string) => void;
}

/**
 * Transient combat effects (fireball explosions, heal glows, mob death
 * poofs). Effects
 * are appended when combat events arrive and each effect component removes
 * itself once its animation has played out.
 */
export const useCombatEffectsStore = create<ICombatEffectsStore>((set) => ({
  effects: [],
  spawnEffect: (kind: CombatEffectKind, position: [number, number, number]) =>
    set((state) => ({
      effects: [
        ...state.effects,
        {
          effect_id: crypto.randomUUID(),
          kind,
          position,
          started_at_ms: performance.now(),
        },
      ],
    })),
  clearEffect: (effect_id: string) =>
    set((state) => ({
      effects: state.effects.filter(
        (effect) => effect.effect_id !== effect_id,
      ),
    })),
}));

export default useCombatEffectsStore;
