// bird-proportions.ts
//
// The body proportions a bird's model is built to (`bird-geometry.ts`) that
// the effects also need: how wide, tall and long its body's egg is, and so
// how high its middle sits over whatever it perches on. Pure.

import type { IBirdLook } from "../bird-kinds";

/** Half the body's width, height and length: a bat's rounder than a bird's. */
export function birdBodyHalfExtents(look: IBirdLook): readonly [number, number, number] {
  const l: number = look.body_length;
  return look.silhouette === "bat" ? [l * 0.3, l * 0.3, l * 0.5] : [l * 0.2, l * 0.22, l * 0.5];
}

/** How high a perched bird's middle sits over its footing: its belly just resting on it. */
export function birdRestHeight(look: IBirdLook): number {
  return birdBodyHalfExtents(look)[1] * 0.9;
}
