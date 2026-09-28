"use client";

import type { IHeldBowDrawSource } from "@/game/items/bow/HeldBowDrawContext";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import {
  getBowAimWeight,
  getBowStringPullFraction,
  getLocalBowDrawFraction,
} from "./bow-draw-state";

export interface ILocalHeldBowDrawSourceOpts {
  /**
   * Whether the bow rights itself in the aim — the third-person hand; the
   * first-person view holds it upright already.
   */
  aimInThirdPerson: boolean;
  /** A fist on the string, for the first-person view (see the context). */
  drawHandColor?: string;
}

/**
 * The local player's bow draw as a held bow reads it (see
 * `HeldBowDrawContext`): straight off `useLocalPlayerBowStore` each frame, so
 * the string and the aim move without re-rendering anything.
 */
export function createLocalHeldBowDrawSource({
  aimInThirdPerson,
  drawHandColor,
}: ILocalHeldBowDrawSourceOpts): IHeldBowDrawSource {
  return {
    getPull: (): number => {
      const { draw } = useLocalPlayerBowStore.getState();
      return draw
        ? getBowStringPullFraction(getLocalBowDrawFraction(draw, performance.now()))
        : 0;
    },
    isNocked: (): boolean => useLocalPlayerBowStore.getState().draw !== null,
    getAimWeight: (): number =>
      aimInThirdPerson
        ? getBowAimWeight(useLocalPlayerBowStore.getState(), performance.now())
        : 0,
    ...(drawHandColor !== undefined ? { drawHandColor } : {}),
  };
}

export default createLocalHeldBowDrawSource;
