import {
  BufferGeometry,
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Quaternion,
  TorusGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  EYE_FRONT_Z,
  EYE_SOCKET_X,
  EYE_SOCKET_Y,
  EYE_SOCKET_Z,
} from "./eye-layout";

/**
 * A pair of glasses laid out around the eyes, in head space (see
 * `eye-layout.ts`): a lens ring in front of each eye, a bridge between
 * them, and a temple arm from each ring's outer edge back along the side of
 * the head.
 */
export interface GlassesLayout {
  /** Radius of each lens ring, centred on its eye socket. */
  readonly lensRadius: number;
  /** Depth of the lens plane: just in front of the eyeballs. */
  readonly lensZ: number;
}

export interface GlassesLayoutInput {
  /** The appearance's `eyeSize`. */
  readonly eyeSize: number;
  /** The eye style's size-1 `extent` (see the eye style registry). */
  readonly eyeExtent: number;
}

/** Ring tube radius: the thickness of the frame's wire. */
export const GLASSES_FRAME_THICKNESS: number = 0.022;
/** How far the lens plane floats in front of the eyeballs. */
const LENS_CLEARANCE: number = 0.04;
/** How much wider than the eye a lens ring is, so the ring clears the eye. */
const LENS_MARGIN: number = 0.05;
/**
 * The biggest lens ring that still leaves a bridge between the two: the
 * sockets are `2 * EYE_SOCKET_X` apart, so beyond this radius the rings
 * would cross the centre line. Oversized eyes simply overflow their lenses.
 */
export const MAX_LENS_RADIUS: number = EYE_SOCKET_X - 0.03;
/** The temples end here: just outside the head sphere, level with the eyes. */
const TEMPLE_END = new Vector3(0.71, EYE_SOCKET_Y, -0.05);

const UP = new Vector3(0, 1, 0);

export function getGlassesLayout({
  eyeSize,
  eyeExtent,
}: GlassesLayoutInput): GlassesLayout {
  return {
    lensRadius: Math.min(MAX_LENS_RADIUS, eyeExtent * eyeSize + LENS_MARGIN),
    lensZ: EYE_SOCKET_Z + EYE_FRONT_Z * eyeSize + LENS_CLEARANCE,
  };
}

/** A thin rod from `start` to `end`. */
function createRod(start: Vector3, end: Vector3, radius: number): BufferGeometry {
  const direction: Vector3 = end.clone().sub(start);
  const length: number = direction.length();
  const middle: Vector3 = start.clone().addScaledVector(direction, 0.5);

  const rod = new CylinderGeometry(radius, radius, length, 6);
  // Cylinders point along +y, so turn the rod onto its direction.
  rod.applyQuaternion(
    new Quaternion().setFromUnitVectors(UP, direction.normalize()),
  );
  return rod.translate(middle.x, middle.y, middle.z);
}

/** The frames: rings, bridge and temples, merged into one geometry. */
export function createGlassesFrameGeometry(layout: GlassesLayout): BufferGeometry {
  const { lensRadius, lensZ } = layout;
  const parts: BufferGeometry[] = [];

  for (const side of [-1, 1] as const) {
    const socketX: number = side * EYE_SOCKET_X;

    parts.push(
      new TorusGeometry(lensRadius, GLASSES_FRAME_THICKNESS, 6, 24).translate(
        socketX,
        EYE_SOCKET_Y,
        lensZ,
      ),
    );

    const templeStart = new Vector3(
      side * (EYE_SOCKET_X + lensRadius),
      EYE_SOCKET_Y,
      lensZ,
    );
    const templeEnd = new Vector3(
      side * TEMPLE_END.x,
      TEMPLE_END.y,
      TEMPLE_END.z,
    );
    parts.push(createRod(templeStart, templeEnd, GLASSES_FRAME_THICKNESS));
  }

  // The bridge spans the gap between the rings' inner edges (plus a little
  // overlap into each ring so it never shows a seam).
  const bridgeLength: number = Math.max(
    GLASSES_FRAME_THICKNESS * 2,
    2 * (EYE_SOCKET_X - lensRadius) + GLASSES_FRAME_THICKNESS * 2,
  );
  parts.push(
    new BoxGeometry(
      bridgeLength,
      GLASSES_FRAME_THICKNESS * 2,
      GLASSES_FRAME_THICKNESS * 2,
    ).translate(0, EYE_SOCKET_Y + lensRadius * 0.35, lensZ),
  );

  const merged: BufferGeometry | null = mergeGeometries(parts, false);

  if (!merged) {
    throw new Error("Failed to merge glasses frame geometry!");
  }

  return merged;
}

/** The two lens discs, filling the rings, for a tinted see-through material. */
export function createGlassesLensGeometry(layout: GlassesLayout): BufferGeometry {
  const { lensRadius, lensZ } = layout;
  const parts: BufferGeometry[] = [-1, 1].map((side: number) =>
    new CircleGeometry(lensRadius, 24).translate(
      side * EYE_SOCKET_X,
      EYE_SOCKET_Y,
      lensZ,
    ),
  );

  const merged: BufferGeometry | null = mergeGeometries(parts, false);

  if (!merged) {
    throw new Error("Failed to merge glasses lens geometry!");
  }

  return merged;
}
