/**
 * Framing math for the wiki's 3D mob previews.
 *
 * The camera is placed from the bounding box of the model that was actually
 * rendered rather than from per-mob-type numbers written down here, so a new
 * mob model — tall, squat, horned — is framed correctly without this file
 * knowing anything about how it is built. (The character headshots frame
 * themselves the same way.)
 */

/** The extents of a mob model, measured about its base at y = 0. */
export interface IMobModelBounds {
  /** Lowest point of the model. */
  minY: number;
  /** Highest point of the model. */
  maxY: number;
  /** Distance from the vertical axis out to the model's widest point. */
  horizontalRadius: number;
}

/** Where to point a preview camera, and how far back to stand it. */
export interface IMobPreviewFrame {
  /** World-space y the camera orbits and looks at. */
  targetY: number;
  /** Distance from the target to place the camera at. */
  distance: number;
}

/** Share of the frame left empty around the model. */
const PREVIEW_PADDING = 1.3 as const satisfies number;

/** A degenerate (or missing) model must not put the camera inside it. */
const MIN_MODEL_SIZE = 0.1 as const satisfies number;

/**
 * Frame a mob model so the whole of it fits in a viewport of the given
 * aspect ratio, with a little padding around it.
 */
export function getMobPreviewFrame(
  bounds: IMobModelBounds,
  verticalFovRadians: number,
  aspectRatio: number,
): IMobPreviewFrame {
  if (!Number.isFinite(bounds.minY) || !Number.isFinite(bounds.maxY)) {
    throw new TypeError("Expected finite model bounds!");
  }
  if (!(verticalFovRadians > 0) || verticalFovRadians >= Math.PI) {
    throw new TypeError(
      "Expected 'verticalFovRadians' to be between 0 and PI radians!",
    );
  }
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    throw new TypeError("Expected 'aspectRatio' to be a positive number!");
  }

  const height: number = Math.max(bounds.maxY - bounds.minY, MIN_MODEL_SIZE);
  const halfHeight: number = height / 2;
  const halfWidth: number = Math.max(bounds.horizontalRadius, MIN_MODEL_SIZE);

  // Fit the model's height in the vertical field of view and its width in the
  // horizontal one, then stand back far enough to satisfy whichever is tighter.
  const tanHalfVertical: number = Math.tan(verticalFovRadians / 2);
  const tanHalfHorizontal: number = tanHalfVertical * aspectRatio;
  const distance: number =
    Math.max(halfHeight / tanHalfVertical, halfWidth / tanHalfHorizontal) *
    PREVIEW_PADDING;

  return { targetY: bounds.minY + halfHeight, distance };
}

export default getMobPreviewFrame;
