// preview-bow-draw.ts
//
// The character editor has no archer behind its preview, so when one of the
// bow clips is picked in the animation selector, a bow in the preview's hand
// follows the clip instead: the string comes back over the draw clip (played
// as authored, over one second), an arrow sits on it, and the bow rights
// itself in the aim just as a player's does. Pure, so it is unit tested.

import {
  BOW_AIM_LOWER_MS,
  BOW_DRAW_RAISE_FRACTION,
  BOW_RELEASE_HOLD_MS,
  getBowStringPullFraction,
} from "@/game/archery/bow-draw-state";

export interface IPreviewBowDraw {
  pull: number;
  nocked: boolean;
  aim: number;
}

const AT_REST: IPreviewBowDraw = { pull: 0, nocked: false, aim: 0 };

/** The draw clip is authored over this long (see clips/bow-drawing.ts). */
const PREVIEW_DRAW_SECONDS = 1;

/** A previewed bow `elapsed_seconds` into playing `clip_id`. */
export function getPreviewBowDraw(
  clip_id: string | null,
  elapsed_seconds: number,
): IPreviewBowDraw {
  const elapsed: number = Math.max(0, elapsed_seconds);
  if (clip_id === "bow_drawing") {
    const fraction: number = Math.min(1, elapsed / PREVIEW_DRAW_SECONDS);
    return {
      pull: getBowStringPullFraction(fraction),
      nocked: true,
      aim: Math.min(1, fraction / BOW_DRAW_RAISE_FRACTION),
    };
  }
  if (clip_id === "bow_release") {
    const lowering: number = elapsed * 1000 - BOW_RELEASE_HOLD_MS;
    return {
      pull: 0,
      nocked: false,
      aim: lowering <= 0 ? 1 : Math.max(0, 1 - lowering / BOW_AIM_LOWER_MS),
    };
  }
  return AT_REST;
}
