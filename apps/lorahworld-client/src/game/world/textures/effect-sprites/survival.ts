// effect-sprites/survival.ts — the icons of the effects that keep a
// player alive where they could not otherwise last: water breathing.

import { rasterizeSprite } from "../sprite-raster";
import { WATER } from "../spell-sprites/shared";
import type { EffectIconSprite } from "./shared";

/** A bubble: its centre and radius, in pixels. */
interface IBubble {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

/** Water breathing: three bubbles rising, a big one below and smaller above. */
const WATER_BREATHING_BUBBLES: readonly IBubble[] = [
  { x: 5.5, y: 11, r: 4.2 },
  { x: 11, y: 6, r: 2.8 },
  { x: 6.5, y: 2.5, r: 1.9 },
];

/**
 * Bubbles drawn as palette rows: a dark rim, a pale inside shading to the
 * lower right, and a white glint at the upper left.
 */
export function bubbleSpriteRows(bubbles: readonly IBubble[], size: number = 16): string[] {
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    let row = "";
    for (let x = 0; x < size; x++) {
      let key = ".";
      for (const bubble of bubbles) {
        const dx: number = x + 0.5 - bubble.x;
        const dy: number = y + 0.5 - bubble.y;
        const d: number = Math.hypot(dx, dy);
        if (d > bubble.r) {
          continue;
        }
        if (d > bubble.r - 1) {
          key = "o";
        } else if (
          Math.hypot(dx + 0.4 * bubble.r, dy + 0.4 * bubble.r) < Math.max(0.75, 0.3 * bubble.r)
        ) {
          key = "c";
        } else if (dx + dy > 0.45 * bubble.r) {
          key = "m";
        } else {
          key = "l";
        }
      }
      row += key;
    }
    rows.push(row);
  }
  return rows;
}

export const SURVIVAL_EFFECT_ICONS = {
  water_breathing: () => rasterizeSprite(bubbleSpriteRows(WATER_BREATHING_BUBBLES), WATER),
} as const satisfies Record<string, EffectIconSprite>;
