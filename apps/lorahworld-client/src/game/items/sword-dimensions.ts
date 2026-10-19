// sword-dimensions.ts
//
// The iron sword's measurements, shared by its model (`SwordModel`) and
// the held weapons' silhouettes the animation tests pose
// (`held-item-silhouettes.ts`). Grip point at the origin, the blade up +Y.

/** How long the blade is, from the crossguard to the point. */
export const SWORD_BLADE_LENGTH = 0.72 as const satisfies number;
export const SWORD_BLADE_WIDTH = 0.075 as const satisfies number;
/** The crossguard's height above the grip point (the origin). */
export const SWORD_GUARD_Y = 0.1 as const satisfies number;
/** How far the crossguard reaches out to either edge. */
export const SWORD_GUARD_HALF_SPAN = 0.12 as const satisfies number;
/** The point's length above the blade's shoulders. */
export const SWORD_POINT_LENGTH = 0.1 as const satisfies number;
