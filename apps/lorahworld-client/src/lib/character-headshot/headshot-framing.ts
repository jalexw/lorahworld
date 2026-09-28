import {
  createPlayerModelShape,
  getCharacterHeightScale,
  type TMeasuredAppearance,
} from "@lorahworld/common/player";

/**
 * How far below the shoulder joints the portrait is cut off, in world units.
 * Enough chest to show the shirt without turning the headshot into a full
 * body shot.
 */
const CHEST_DEPTH_BELOW_SHOULDERS = 0.5 as const satisfies number;

/** Breathing room above the highest point of the character's hair. */
const HEADROOM_ABOVE_MODEL = 0.12 as const satisfies number;

/** A square, vertically centred slice of the character to point a camera at. */
export interface IHeadshotFrame {
  /** World-space y the frame is centred on. */
  centerY: number;
  /**
   * Half the frame's height in world units. The frame is square, so this is
   * also half its width.
   */
  halfExtent: number;
}

/**
 * Frame the head and shoulders of a character whose model reaches up to
 * `modelTopY`.
 *
 * The top of the frame is measured from the model itself (the bounding box of
 * whatever was actually rendered, hair included) rather than from hard-coded
 * head or hair dimensions, so tall hair styles and scaled-up heads stay in
 * shot without this file knowing anything about how either is built. The
 * bottom comes from the shoulder joint of the rig the appearance is drawn
 * on (its rig style), scaled by the character's appearance height scale —
 * the model renders uniformly scaled by it, so the shoulders of a short or
 * tall character sit at the base joint height times that scale (the chest
 * depth below them scales along, keeping the portrait's crop proportional
 * to the body).
 */
export function getHeadshotFrame(
  modelTopY: number,
  appearance: TMeasuredAppearance = null,
): IHeadshotFrame {
  const heightScale: number = getCharacterHeightScale(appearance);
  const shoulderY: number =
    createPlayerModelShape(appearance).shoulderLeft.y * heightScale;

  const top: number = modelTopY + HEADROOM_ABOVE_MODEL;
  const bottom: number =
    shoulderY - CHEST_DEPTH_BELOW_SHOULDERS * heightScale;

  // A model shorter than the cut-off (nothing rendered, or a degenerate
  // appearance) would otherwise produce an inverted or zero-height frame.
  const height: number = Math.max(top - bottom, 0.1);

  return {
    centerY: bottom + height / 2,
    halfExtent: height / 2,
  };
}

export default getHeadshotFrame;
