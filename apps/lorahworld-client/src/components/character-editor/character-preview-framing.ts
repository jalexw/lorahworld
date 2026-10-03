import {
  createPlayerModelShape,
  getCharacterHeightScale,
  type TMeasuredAppearance,
} from "@lorahworld/common/player";

/** How far back from the character the preview camera sits. */
const CAMERA_DISTANCE = 10 as const satisfies number;

/**
 * How far above the point it is aimed at the camera sits, so the pose reads
 * slightly from above rather than dead-on.
 */
const CAMERA_HEIGHT_ABOVE_FOCUS = 2.6 as const satisfies number;

/**
 * The world-space height the character editor's preview camera is aimed at:
 * the middle of the torso.
 *
 * The character model stands with its feet at the origin, so aiming at the
 * origin — what an unconfigured `OrbitControls` does — puts the feet at the
 * centre of the viewport and orbits the camera around them, leaving the
 * character hanging in the top half of the frame. The torso midpoint is
 * measured from the rig itself (the hips and the top of the torso), so it
 * follows the model rather than a hard-coded guess, and is scaled by the
 * appearance's height scale because the whole model is rendered inside one
 * uniformly scaled group.
 *
 * The rig style sets the joint heights (a petite torso sits lower); body type
 * shapes the rig's width, not its joint heights, so it does not enter into
 * this.
 */
export function getCharacterPreviewFocusHeight(
  appearance: TMeasuredAppearance = null,
): number {
  const shape = createPlayerModelShape(appearance);
  const torsoCenterY: number = shape.torsoBottom.midpoint(shape.torsoTop).y;
  return torsoCenterY * getCharacterHeightScale(appearance);
}

/**
 * A `[x, y, z]` orbit target aimed at the middle of the character's torso.
 */
export function getCharacterPreviewOrbitTarget(
  appearance: TMeasuredAppearance = null,
): [number, number, number] {
  return [0, getCharacterPreviewFocusHeight(appearance), 0];
}

/**
 * Where the preview camera starts out. Framed around a default-height
 * character; the camera itself stays put as the height slider moves (only the
 * orbit target follows), so editing a character never yanks the view the
 * player has orbited to.
 */
export const CHARACTER_PREVIEW_CAMERA_POSITION: [number, number, number] = [
  0,
  getCharacterPreviewFocusHeight() + CAMERA_HEIGHT_ABOVE_FOCUS,
  CAMERA_DISTANCE,
];

export default getCharacterPreviewFocusHeight;
