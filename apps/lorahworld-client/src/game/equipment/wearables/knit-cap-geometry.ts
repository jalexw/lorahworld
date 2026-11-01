import type { HeadCovering } from "@/game/character/CharacterModel/hair-under-hat";

/**
 * The knit cap, in head space (see `wizard-hat-geometry.ts`): a snug dome
 * of wool over the cranium above a folded-up cuff that sits just over the
 * brows (above `HEAD_FEATURES_TOP_Y`, so no face reaches into it), and a
 * pom-pom on top.
 */
export const KNIT_CAP_CUFF_BOTTOM_Y = 0.4 as const satisfies number;
export const KNIT_CAP_CUFF_TOP_Y = 0.54 as const satisfies number;
export const KNIT_CAP_CUFF_RADIUS = 0.615 as const satisfies number;
/** The dome is a sphere round the head's centre, a little stretched upward. */
export const KNIT_CAP_DOME_RADIUS = 0.77 as const satisfies number;
export const KNIT_CAP_DOME_STRETCH = 1.06 as const satisfies number;
export const KNIT_CAP_POM_RADIUS = 0.13 as const satisfies number;
const WOOL_THICKNESS = 0.035 as const satisfies number;

export const KNIT_CAP_POM_Y: number = KNIT_CAP_DOME_RADIUS * KNIT_CAP_DOME_STRETCH + KNIT_CAP_POM_RADIUS * 0.6;
export const KNIT_CAP_TOP_Y: number = KNIT_CAP_POM_Y + KNIT_CAP_POM_RADIUS;

/** The inside of the dome at a height. */
function domeInnerRadius(y: number): number {
  const radius: number = KNIT_CAP_DOME_RADIUS - WOOL_THICKNESS;
  const scaledY: number = y / KNIT_CAP_DOME_STRETCH;
  return Math.sqrt(Math.max(0, radius * radius - scaledY * scaledY));
}

export const KNIT_CAP_COVERING: HeadCovering = {
  id: "knit_cap",
  brimY: KNIT_CAP_CUFF_BOTTOM_Y,
  topY: (KNIT_CAP_DOME_RADIUS - WOOL_THICKNESS) * KNIT_CAP_DOME_STRETCH,
  innerRadius: (y: number): number =>
    Math.min(KNIT_CAP_CUFF_RADIUS - WOOL_THICKNESS, domeInnerRadius(y)),
  tilt: 0,
};
