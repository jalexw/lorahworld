// wand-dimensions.ts — the wand's measurements (grip at the origin, length
// up +Y): what `WandModel` draws and `held-item-silhouettes` checks.
// A third of a staff's length (`FireStaffModel`: 1.1, 0.38 below the grip)
// and a third of its girth.

/** The shaft, pommel to collar. */
export const WAND_SHAFT_LENGTH = 0.4;
/** How much of the shaft hangs below the grip point (the origin). */
export const WAND_BELOW_GRIP = 0.1;
export const WAND_SHAFT_RADIUS_BOTTOM = 0.016;
export const WAND_SHAFT_RADIUS_TOP = 0.011;
/** Where the shaft ends and the collar sits. */
export const WAND_SHAFT_TOP_Y: number = WAND_SHAFT_LENGTH - WAND_BELOW_GRIP;
export const WAND_COLLAR_HEIGHT = 0.025;
/** The middle of the tip, just above the collar. */
export const WAND_TIP_Y: number = WAND_SHAFT_TOP_Y + WAND_COLLAR_HEIGHT + 0.035;
/** The highest point of any tip. */
export const WAND_TIP_TOP_Y: number = WAND_TIP_Y + 0.07;
/** The wrapped grip, centred on the fist. */
export const WAND_GRIP_LENGTH = 0.14;
export const WAND_GRIP_RADIUS = 0.019;

/** The shaft's radius at height `y` (it tapers toward the tip). */
export function wandShaftRadiusAt(y: number): number {
  const t: number = Math.min(1, Math.max(0, (y + WAND_BELOW_GRIP) / WAND_SHAFT_LENGTH));
  return WAND_SHAFT_RADIUS_BOTTOM + (WAND_SHAFT_RADIUS_TOP - WAND_SHAFT_RADIUS_BOTTOM) * t;
}
