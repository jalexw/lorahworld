import type { HeadCovering } from "@/game/character/CharacterModel/hair-under-hat";
import { HEAD_SPACE_RADIUS } from "./wizard-hat-geometry";

/**
 * A wide, flat straw hat in head space (see `wizard-hat-geometry.ts` for
 * the convention): a shallow domed crown sitting on the head with a broad,
 * slightly drooping brim.
 */
export const STRAW_HAT_BRIM_RADIUS = 1.15 as const satisfies number;
export const STRAW_HAT_BRIM_THICKNESS = 0.05 as const satisfies number;
export const STRAW_HAT_CROWN_RADIUS = 0.62 as const satisfies number;
export const STRAW_HAT_CROWN_HEIGHT = 0.32 as const satisfies number;
/** How far the brim sits down the head sphere from its top. */
const HAT_SINK = 0.2 as const satisfies number;

export const STRAW_HAT_BRIM_Y: number = HEAD_SPACE_RADIUS - HAT_SINK;
export const STRAW_HAT_CROWN_BASE_Y: number =
  STRAW_HAT_BRIM_Y + STRAW_HAT_BRIM_THICKNESS / 2;
/** The top of the crown: the hat's highest point. */
export const STRAW_HAT_TOP_Y: number =
  STRAW_HAT_CROWN_BASE_Y + STRAW_HAT_CROWN_HEIGHT;

/** The crown narrows from its base radius to this share of it at the top. */
export const STRAW_HAT_CROWN_TOP_SCALE = 0.85 as const satisfies number;

/** The inside of the crown, which the hair and head are kept within. */
export const STRAW_HAT_COVERING: HeadCovering = {
  id: "straw_hat",
  brimY: STRAW_HAT_BRIM_Y - STRAW_HAT_BRIM_THICKNESS / 2,
  topY: STRAW_HAT_TOP_Y,
  innerRadius: (y: number): number => {
    const t: number = Math.min(
      1,
      Math.max(0, (y - STRAW_HAT_CROWN_BASE_Y) / STRAW_HAT_CROWN_HEIGHT),
    );
    return STRAW_HAT_CROWN_RADIUS * (1 + (STRAW_HAT_CROWN_TOP_SCALE - 1) * t);
  },
  tilt: 0,
};
