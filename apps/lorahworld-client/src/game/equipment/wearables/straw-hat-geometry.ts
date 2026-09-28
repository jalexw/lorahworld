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
