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
  /** The right eye socket's centre (the left mirrors it). */
  readonly socketX: number;
  readonly socketY: number;
}

export interface GlassesLayoutInput {
  /** The appearance's `eyeSize`. */
  readonly eyeSize: number;
  /** The eye style's size-1 `extent` (see the eye style registry). */
  readonly eyeExtent: number;
  /** Where the face's layout put the right eye's socket. */
  readonly socketX: number;
  readonly socketY: number;
  /** The furthest forward any part of the eyes reaches. */
  readonly eyeFrontZ: number;
}

/** Ring tube radius: the thickness of the frame's wire. */
export const GLASSES_FRAME_THICKNESS: number = 0.022;
/** How far the lens plane floats in front of the eyeballs. */
const LENS_CLEARANCE: number = 0.04;
/** How much wider than the eye a lens ring is, so the ring clears the eye. */
const LENS_MARGIN: number = 0.05;
/**
 * How much of the gap between the eyes the bridge always keeps: a lens
 * ring is never so big that it would cross the centre line (the sockets
 * are `2 * socketX` apart). Oversized eyes simply overflow their lenses.
 */
export const LENS_BRIDGE_GAP: number = 0.03;
/** The temples end here: just outside the head sphere, beside the eyes. */
const TEMPLE_END_X: number = 0.71;
const TEMPLE_END_Z: number = -0.05;

const UP = new Vector3(0, 1, 0);

export function getGlassesLayout({
  eyeSize,
  eyeExtent,
  socketX,
  socketY,
  eyeFrontZ,
}: GlassesLayoutInput): GlassesLayout {
  return {
    lensRadius: Math.min(socketX - LENS_BRIDGE_GAP, eyeExtent * eyeSize + LENS_MARGIN),
    lensZ: eyeFrontZ + LENS_CLEARANCE,
    socketX,
    socketY,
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
  const { lensRadius, lensZ, socketX: eyeSocketX, socketY: eyeSocketY } = layout;
  const parts: BufferGeometry[] = [];

  for (const side of [-1, 1] as const) {
    const socketX: number = side * eyeSocketX;

    parts.push(
      new TorusGeometry(lensRadius, GLASSES_FRAME_THICKNESS, 6, 24).translate(
        socketX,
        eyeSocketY,
        lensZ,
      ),
    );

    const templeStart = new Vector3(
      side * (eyeSocketX + lensRadius),
      eyeSocketY,
      lensZ,
    );
    const templeEnd = new Vector3(side * TEMPLE_END_X, eyeSocketY, TEMPLE_END_Z);
    parts.push(createRod(templeStart, templeEnd, GLASSES_FRAME_THICKNESS));
  }

  // The bridge spans the gap between the rings' inner edges (plus a little
  // overlap into each ring so it never shows a seam).
  const bridgeLength: number = Math.max(
    GLASSES_FRAME_THICKNESS * 2,
    2 * (eyeSocketX - lensRadius) + GLASSES_FRAME_THICKNESS * 2,
  );
  parts.push(
    new BoxGeometry(
      bridgeLength,
      GLASSES_FRAME_THICKNESS * 2,
      GLASSES_FRAME_THICKNESS * 2,
    ).translate(0, eyeSocketY + lensRadius * 0.35, lensZ),
  );

  const merged: BufferGeometry | null = mergeGeometries(parts, false);

  if (!merged) {
    throw new Error("Failed to merge glasses frame geometry!");
  }

  return merged;
}

/** The two lens discs, filling the rings, for a tinted see-through material. */
export function createGlassesLensGeometry(layout: GlassesLayout): BufferGeometry {
  const { lensRadius, lensZ, socketX, socketY } = layout;
  const parts: BufferGeometry[] = [-1, 1].map((side: number) =>
    new CircleGeometry(lensRadius, 24).translate(side * socketX, socketY, lensZ),
  );

  const merged: BufferGeometry | null = mergeGeometries(parts, false);

  if (!merged) {
    throw new Error("Failed to merge glasses lens geometry!");
  }

  return merged;
}
