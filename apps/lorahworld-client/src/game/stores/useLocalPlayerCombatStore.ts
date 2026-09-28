"use client";

import { create } from "zustand";
import type { CharacterAnimationClipId } from "@/game/character/CharacterAnimations/CharacterAnimationClipLoaders";

/** A one-shot combat animation the local character is currently playing. */
export interface LocalPlayerCombatAction {
  clipId: CharacterAnimationClipId;
  /** performance.now() when the action was triggered. */
  startedAtMs: number;
  /**
   * How long the action overrides the movement animation for; `Infinity`
   * for one held until something replaces or clears it (a bow held at
   * draw).
   */
  durationMs: number;
  /**
   * How fast the clip plays (1 = as authored): the bow's draw clip is
   * stretched to the archer's real draw time.
   */
  playbackRate: number;
}

export interface ITriggerCombatActionOptions {
  /** See {@link LocalPlayerCombatAction.playbackRate}; defaults to 1. */
  playbackRate?: number;
}

export interface ILocalPlayerCombatStore {
  /**
   * The active one-shot action animation, if any. While set (and not yet
   * expired) the animation controller plays it instead of the velocity-driven
   * movement clip (or, for an upper-body clip, over the movement clip's
   * legs); it is read from the frame loop via getState(), never subscribed
   * to, so triggering an action does not re-render the scene.
   */
  action: LocalPlayerCombatAction | null;
  /** performance.now() of the last time the local player took damage. */
  lastDamagedAtMs: number | null;
  triggerAction: (
    clipId: CharacterAnimationClipId,
    durationMs: number,
    options?: ITriggerCombatActionOptions,
  ) => void;
  /** Stop the action early (a bow lowered without a shot). */
  clearAction: () => void;
  markLocalPlayerDamaged: () => void;
}

export const useLocalPlayerCombatStore = create<ILocalPlayerCombatStore>(
  (set) => ({
    action: null,
    lastDamagedAtMs: null,
    triggerAction: (
      clipId: CharacterAnimationClipId,
      durationMs: number,
      options?: ITriggerCombatActionOptions,
    ) =>
      set({
        action: {
          clipId,
          startedAtMs: performance.now(),
          durationMs,
          playbackRate: options?.playbackRate ?? 1,
        },
      }),
    clearAction: () => set({ action: null }),
    markLocalPlayerDamaged: () => set({ lastDamagedAtMs: performance.now() }),
  }),
);

export default useLocalPlayerCombatStore;
