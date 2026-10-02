import type { HeadCovering } from "@/game/character/CharacterModel/hair-under-hat";

/**
 * Where a pointed wizard's hat sits on the character rig's head — pure
 * numbers, so they can be tested without a scene.
 *
 * Like the hair and the goblin's horns, the hat is authored in *head space*:
 * the head's cranium is a sphere of radius {@link HEAD_SPACE_RADIUS} at the
 * origin, +y is up, and the `Head` component scales the whole space by the
 * rig's head scale times the appearance's `headScale`, so the hat fits every
 * build and nods along with the head.
 *
 * The hat is a flat brim, a straight crown standing on it (which is what
 * covers the head — see {@link WIZARD_HAT_COVERING}), and a pointed tip
 * bent back off the top of the crown.
 */

/** Radius of the rig's unscaled head sphere (see the rig proportions). */
export const HEAD_SPACE_RADIUS = 0.7 as const satisfies number;

/** The brim: a wide, thin disc resting on the crown of the head. */
export const WIZARD_HAT_BRIM_RADIUS = 0.95 as const satisfies number;
export const WIZARD_HAT_BRIM_THICKNESS = 0.05 as const satisfies number;

/** The crown: a straight, tapering drum standing on the brim. */
export const WIZARD_HAT_CROWN_BASE_RADIUS = 0.52 as const satisfies number;
export const WIZARD_HAT_CROWN_TOP_RADIUS = 0.36 as const satisfies number;
export const WIZARD_HAT_CROWN_HEIGHT = 0.42 as const satisfies number;

/** The tip: a cone on the crown's top, bent back by its tilt. */
export const WIZARD_HAT_TIP_HEIGHT = 0.62 as const satisfies number;
export const WIZARD_HAT_TIP_TILT_RADIANS = -0.42 as const satisfies number;

/** How far the brim sits down the head sphere from its top (it perches, not hovers). */
const HAT_SINK = 0.16 as const satisfies number;

/** The y (head space) of the brim's centre. */
export const WIZARD_HAT_BRIM_Y: number = HEAD_SPACE_RADIUS - HAT_SINK;

/** The y of the crown's base (the top of the brim) and of its top. */
export const WIZARD_HAT_CROWN_BASE_Y: number =
  WIZARD_HAT_BRIM_Y + WIZARD_HAT_BRIM_THICKNESS / 2;
export const WIZARD_HAT_CROWN_TOP_Y: number =
  WIZARD_HAT_CROWN_BASE_Y + WIZARD_HAT_CROWN_HEIGHT;

/** The y (head space) of the crown's centre. */
export const WIZARD_HAT_CONE_CENTER_Y: number =
  WIZARD_HAT_CROWN_BASE_Y + WIZARD_HAT_CROWN_HEIGHT / 2;

/**
 * The highest point of the hat in head space: the tip, a little lower than
 * its full height because it bends back.
 */
export const WIZARD_HAT_TIP_Y: number =
  WIZARD_HAT_CROWN_TOP_Y +
  WIZARD_HAT_TIP_HEIGHT * Math.cos(WIZARD_HAT_TIP_TILT_RADIANS);

/** The inside of the crown, which the hair and head are kept within. */
export const WIZARD_HAT_COVERING: HeadCovering = {
  id: "wizard_hat",
  brimY: WIZARD_HAT_BRIM_Y - WIZARD_HAT_BRIM_THICKNESS / 2,
  topY: WIZARD_HAT_CROWN_TOP_Y,
  innerRadius: (y: number): number => {
    const t: number = Math.min(
      1,
      Math.max(0, (y - WIZARD_HAT_CROWN_BASE_Y) / WIZARD_HAT_CROWN_HEIGHT),
    );
    return (
      WIZARD_HAT_CROWN_BASE_RADIUS +
      (WIZARD_HAT_CROWN_TOP_RADIUS - WIZARD_HAT_CROWN_BASE_RADIUS) * t
    );
  },
  tilt: 0,
};
