"use client";

import { create } from "zustand";
import type { IBowAimState, ILocalBowDraw } from "@/game/archery/bow-draw-state";

export interface ILocalPlayerBowStore extends IBowAimState {
  /** A draw began (left mousedown with a bow and arrows). */
  startDraw: (draw: ILocalBowDraw) => void;
  /** The draw ended: loosed (`true`) or lowered without a shot. */
  endDraw: (loosed: boolean) => void;
  /** Forget everything (leaving or swapping worlds). */
  reset: () => void;
}

/**
 * The local player's bow draw, read by the frame loop (via getState()) for
 * the string, the aim and the charge ring, so a draw re-renders nothing.
 * See `game/archery/bow-draw-state.ts` for the curves read off it.
 */
export const useLocalPlayerBowStore = create<ILocalPlayerBowStore>((set) => ({
  draw: null,
  lowered_at_ms: null,
  loosed: false,
  startDraw: (draw: ILocalBowDraw): void => set({ draw }),
  endDraw: (loosed: boolean): void =>
    set({ draw: null, lowered_at_ms: performance.now(), loosed }),
  reset: (): void => set({ draw: null, lowered_at_ms: null, loosed: false }),
}));

export default useLocalPlayerBowStore;
