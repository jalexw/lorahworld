// fishing-rod-dimensions.ts
//
// The fishing rod's measurements (rig units, the held-item convention: the
// fist at the origin, the rod up +Y): shared by its model, the first-person
// view and the line drawn from its tip.

/** How far the cork butt reaches below the fist. */
export const FISHING_ROD_BUTT_BELOW_GRIP = 0.12 as const satisfies number;

/** From the fist to the rod's tip. */
export const FISHING_ROD_LENGTH = 1.55 as const satisfies number;

/** The cork grip's top, above the fist. */
export const FISHING_ROD_GRIP_TOP = 0.2 as const satisfies number;

/** The rod's radius at the grip's top and at its tip. */
export const FISHING_ROD_BASE_RADIUS = 0.022 as const satisfies number;
export const FISHING_ROD_TIP_RADIUS = 0.008 as const satisfies number;

/** Where the line guides sit along the rod, on its underside (+Z). */
export const FISHING_ROD_GUIDE_HEIGHTS: readonly number[] = [0.5, 0.86, 1.16, 1.4];

/** Where the float rests hooked on the first guide while no line is out. */
export const FISHING_ROD_STOWED_FLOAT_HEIGHT = 0.36 as const satisfies number;

/** The float's radius (on the rod and out on the water alike). */
export const FISHING_FLOAT_RADIUS = 0.07 as const satisfies number;

/** The rod's colours: its icon's palette (`textures/fishing-sprites.ts`). */
export const FISHING_ROD_COLORS = {
  wood: "#a07040",
  wood_tip: "#c49660",
  cork: "#d6b078",
  cork_shade: "#a07a4c",
  reel: "#6e727c",
  reel_rim: "#c4c8d0",
  line: "#e8ecf0",
  float_red: "#d63434",
  float_white: "#f8f8f8",
} as const;
