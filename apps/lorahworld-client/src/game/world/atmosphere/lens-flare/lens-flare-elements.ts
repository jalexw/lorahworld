// lens-flare-elements.ts
//
// What the sun's lens flare is made of — a table, like the game's other
// content: each element is one sprite (`textures/lens-flare-sprites.ts`)
// placed along the line from the sun through the middle of the view, the
// way reflections inside a lens fall. `offset` 0 is on the sun, 1 the
// middle of the view, 2 as far beyond it as the sun is on this side.
// Adding a row adds a piece of the flare.

import type { LensFlareSprite } from "@/game/world/textures/lens-flare-sprites";

export interface ILensFlareElement {
  sprite: LensFlareSprite;
  /** Where along the sun → centre line it sits (0 the sun, 1 the centre, 2 mirrored). */
  offset: number;
  /** Its width as a share of the view's height. */
  size: number;
  /** Its colour (sRGB hex), tinted further by the sun's own colour. */
  color: string;
  /** How much of it is added onto the view at full strength, in [0, 1]. */
  opacity: number;
  /**
   * Whether it is a reflection off the line (a ghost or a ring), which
   * dims as the sun nears the view's edge; the glow and the rays on the
   * sun itself do not.
   */
  ghost: boolean;
}

export const LENS_FLARE_ELEMENTS: readonly ILensFlareElement[] = [
  // On the sun: a wide warm glow and a burst of rays
  { sprite: "glow", offset: 0, size: 1.05, color: "#ffe6b0", opacity: 0.2, ghost: false },
  { sprite: "burst", offset: 0, size: 0.46, color: "#fff3d2", opacity: 0.4, ghost: false },
  // Ghosts strung along the line, small near the sun
  { sprite: "disc", offset: 0.34, size: 0.045, color: "#ffc97a", opacity: 0.2, ghost: true },
  { sprite: "disc", offset: 0.58, size: 0.085, color: "#9be8c4", opacity: 0.12, ghost: true },
  { sprite: "ring", offset: 0.84, size: 0.13, color: "#b6c6ff", opacity: 0.1, ghost: true },
  // …and past the middle of the view, larger and fainter
  { sprite: "disc", offset: 1.22, size: 0.06, color: "#ffb3d6", opacity: 0.14, ghost: true },
  { sprite: "disc", offset: 1.5, size: 0.16, color: "#a6d6ff", opacity: 0.08, ghost: true },
  { sprite: "ring", offset: 1.86, size: 0.3, color: "#ffe0a2", opacity: 0.07, ghost: true },
];
