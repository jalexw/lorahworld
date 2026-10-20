"use client";

import { create } from "zustand";
import type { SpellId } from "@lorahworld/common/Combat";
import type { SpellVisualKind } from "@/game/world/effects/spells/spell-effect-visuals";

/** The most spell visuals playing at once; the oldest give way beyond it. */
export const MAX_SPELL_VISUALS = 24;

/**
 * A spell visual playing at a fixed spot in the world: a buff's sparkle,
 * an aura's ring, a strike's lightning or eruption, a chain's leaping
 * bolt or a blink's flashes (see
 * `world/effects/spells/`).
 */
export interface SpellVisualEffect {
  effect_id: string;
  spell_id: SpellId;
  kind: SpellVisualKind;
  position: [number, number, number];
  /** The reach it is drawn to (0: just the one it plays on). */
  radius: number;
  /** The way it went, in order, for a spell that travels (a chain's leaps, a blink). */
  path?: readonly [number, number, number][];
  /** performance.now() when it started playing. */
  started_at_ms: number;
}

export type TSpellVisualSpawn = Omit<SpellVisualEffect, "effect_id" | "started_at_ms">;

export interface ISpellEffectsStore {
  effects: readonly SpellVisualEffect[];
  spawnSpellVisuals: (visuals: readonly TSpellVisualSpawn[]) => void;
  clearSpellVisual: (effect_id: string) => void;
  clearSpellVisuals: () => void;
}

/**
 * The spell visuals playing in the world, appended when `spellEffectPlayed`
 * events arrive (`hooks/useHandleSpellEffectEvents.ts`); each visual's
 * component removes itself once it has played out.
 */
export const useSpellEffectsStore = create<ISpellEffectsStore>((set) => ({
  effects: [],
  spawnSpellVisuals: (visuals: readonly TSpellVisualSpawn[]) => {
    if (visuals.length === 0) return;
    const started_at_ms: number = performance.now();
    set((state) => ({
      effects: [
        ...state.effects,
        ...visuals.map(
          (visual): SpellVisualEffect => ({
            ...visual,
            effect_id: crypto.randomUUID(),
            started_at_ms,
          }),
        ),
      ].slice(-MAX_SPELL_VISUALS),
    }));
  },
  clearSpellVisual: (effect_id: string) =>
    set((state) => {
      if (!state.effects.some((effect) => effect.effect_id === effect_id)) {
        return state;
      }
      return { effects: state.effects.filter((effect) => effect.effect_id !== effect_id) };
    }),
  clearSpellVisuals: () => set({ effects: [] }),
}));

export default useSpellEffectsStore;
