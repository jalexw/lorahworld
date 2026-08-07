"use client";

import { create } from "zustand";
import type { CharacterAnimationClipId } from "@/game/character/CharacterAnimations/CharacterAnimationClipLoaders";

/** A one-shot combat animation the local character is currently playing. */
export interface LocalPlayerCombatAction {
  clipId: CharacterAnimationClipId;
  /** performance.now() when the action was triggered. */
  startedAtMs: number;
  /** How long the action overrides the movement animation for. */
  durationMs: number;
}

export interface ILocalPlayerCombatStore {
  /**
   * The active one-shot action animation, if any. While set (and not yet
   * expired) the animation controller plays it instead of the velocity-driven
   * movement clip; it is read from the frame loop via getState(), never
   * subscribed to, so triggering an action does not re-render the scene.
   */
  action: LocalPlayerCombatAction | null;
  /** performance.now() of the last time the local player took damage. */
  lastDamagedAtMs: number | null;
  triggerAction: (
    clipId: CharacterAnimationClipId,
    durationMs: number,
  ) => void;
  markLocalPlayerDamaged: () => void;
}

export const useLocalPlayerCombatStore = create<ILocalPlayerCombatStore>(
  (set) => ({
    action: null,
    lastDamagedAtMs: null,
    triggerAction: (clipId: CharacterAnimationClipId, durationMs: number) =>
      set({
        action: { clipId, startedAtMs: performance.now(), durationMs },
      }),
    markLocalPlayerDamaged: () => set({ lastDamagedAtMs: performance.now() }),
  }),
);

export default useLocalPlayerCombatStore;
