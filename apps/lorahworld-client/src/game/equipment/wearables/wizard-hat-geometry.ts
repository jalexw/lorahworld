/**
 * Where a pointed wizard's hat sits on the character rig's head — pure
 * numbers, so they can be tested without a scene.
 *
 * Like the hair and the goblin's horns, the hat is authored in *head space*:
 * the head is a sphere of radius {@link HEAD_SPACE_RADIUS} at the origin,
 * +y is up, and the `Head` component scales the whole space by the rig's
 * head scale times the appearance's `headScale`, so the hat fits every
 * build and nods along with the head.
 */

/** Radius of the rig's unscaled head sphere (see the rig proportions). */
export const HEAD_SPACE_RADIUS = 0.7 as const satisfies number;

/** The brim: a wide, thin disc resting on the crown of the head. */
export const WIZARD_HAT_BRIM_RADIUS = 0.95 as const satisfies number;
export const WIZARD_HAT_BRIM_THICKNESS = 0.05 as const satisfies number;

/** The cone above the brim, and how much it leans back. */
export const WIZARD_HAT_CONE_RADIUS = 0.52 as const satisfies number;
export const WIZARD_HAT_CONE_HEIGHT = 1.0 as const satisfies number;
export const WIZARD_HAT_CONE_TILT_RADIANS = -0.18 as const satisfies number;

/** How far the brim sits down the head sphere from its top (it perches, not hovers). */
const HAT_SINK = 0.16 as const satisfies number;

/** The y (head space) of the brim's centre. */
export const WIZARD_HAT_BRIM_Y: number = HEAD_SPACE_RADIUS - HAT_SINK;

/** The y (head space) of the cone's centre — it stands on the brim. */
export const WIZARD_HAT_CONE_CENTER_Y: number =
  WIZARD_HAT_BRIM_Y + WIZARD_HAT_BRIM_THICKNESS / 2 + WIZARD_HAT_CONE_HEIGHT / 2;

/**
 * The highest point of the hat in head space: the cone's tip, a little
 * lower than its full height because it leans back.
 */
export const WIZARD_HAT_TIP_Y: number =
  WIZARD_HAT_CONE_CENTER_Y +
  (WIZARD_HAT_CONE_HEIGHT / 2) * Math.cos(WIZARD_HAT_CONE_TILT_RADIANS);
