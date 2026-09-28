// animation-layer-pick.ts
//
// Which actions the character animation controller plays this frame: the
// movement clip on its own, a full-body one-shot (a swing, a cast) in its
// place, or an upper-body one-shot (a bow drawn or loosed) over the
// movement clip's lower-body variant — see `animation-layers.ts`.

import { lowerBodyActionKey } from "./animation-layers";

export interface IAnimationLayerPick {
  /**
   * The action key playing the body — the movement clip, a full-body
   * one-shot, or (under an upper-body clip) the movement clip's lower-body
   * variant.
   */
  base: string;
  /**
   * The movement clip the base plays (whole or just its legs), or null when
   * a full-body one-shot has the body.
   */
  baseMovement: string | null;
  /** The upper-body clip playing over the base's legs, or null. */
  upper: string | null;
}

export function pickAnimationLayers(
  movement: string,
  combat: string | null,
  isUpperBodyClip: (clip_id: string) => boolean,
): IAnimationLayerPick {
  if (combat === null) {
    return { base: movement, baseMovement: movement, upper: null };
  }
  if (isUpperBodyClip(combat)) {
    return {
      base: lowerBodyActionKey(movement),
      baseMovement: movement,
      upper: combat,
    };
  }
  return { base: combat, baseMovement: null, upper: null };
}
