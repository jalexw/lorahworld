import { EVIL_WIZARD_APPEARANCE } from "@lorahworld/common/Combat";
import {
  getCharacterHeightScale,
  PlayerModelShape,
} from "@lorahworld/common/player";

/**
 * Where an evil wizard's pointed hat sits and how far its overhead health
 * bar has to float to clear the tip — pure numbers, so they can be tested
 * without a scene.
 *
 * Like the goblin's horns, the hat is authored in *head space*: the head
 * is a sphere of radius {@link WIZARD_HEAD_RADIUS} at the origin, +y is
 * up, and the `Head` component scales the whole space by the appearance's
 * `headScale`.
 */

/** Radius of the rig's head sphere (see `Head.tsx`). */
export const WIZARD_HEAD_RADIUS = 0.7 as const satisfies number;

/** The brim: a wide, thin disc resting on the crown of the head. */
export const WIZARD_HAT_BRIM_RADIUS = 0.95 as const satisfies number;
export const WIZARD_HAT_BRIM_THICKNESS = 0.05 as const satisfies number;

/** The cone above the brim, and how much it leans back. */
export const WIZARD_HAT_CONE_RADIUS = 0.52 as const satisfies number;
export const WIZARD_HAT_CONE_HEIGHT = 1.0 as const satisfies number;
export const WIZARD_HAT_CONE_TILT_RADIANS = -0.18 as const satisfies number;

/** How far the brim sits down the head sphere from its top (it perches, not hovers). */
const HAT_SINK = 0.16 as const satisfies number;

/** Gap between the hat's tip and the health bar above it. */
const HEALTH_BAR_CLEARANCE = 0.25 as const satisfies number;

/** The y (head space) of the brim's centre. */
export const WIZARD_HAT_BRIM_Y: number = WIZARD_HEAD_RADIUS - HAT_SINK;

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

/**
 * How high above an evil wizard's feet its health bar floats: the head
 * joint of the rig plus the hat's tip (scaled by the head scale), all
 * scaled by the wizard's height, plus a little clearance — the same
 * arithmetic as the goblin's bar over its horns.
 */
export const EVIL_WIZARD_HEALTH_BAR_HEIGHT: number =
  (new PlayerModelShape({ bodyType: EVIL_WIZARD_APPEARANCE.bodyType }).head.y +
    EVIL_WIZARD_APPEARANCE.headScale * WIZARD_HAT_TIP_Y) *
    getCharacterHeightScale(EVIL_WIZARD_APPEARANCE) +
  HEALTH_BAR_CLEARANCE;
