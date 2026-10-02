import type { EyeType, IFaceFeatures } from "@lorahworld/common/player";
import { getEyeStyle } from "../eye-style-registry";
import { EYE_FRONT_Z, EYE_SOCKET_X, EYE_SOCKET_Y } from "../eye-layout";
import { createHeadField, type HeadField } from "./head-field";
import { fieldNormal, findFaceSurfaceZ } from "./head-surface";
import type { Vec3 } from "./sdf";

/** Everything about an appearance the face's layout depends on. */
export interface FaceLayoutInput {
  readonly features: IFaceFeatures;
  readonly eyeType: EyeType;
  /** The appearance's `eyeSize`. */
  readonly eyeSize: number;
}

/** Where one eye sits: its unit eye space is placed, turned and scaled by this. */
export interface EyePlacement {
  readonly position: Vec3;
  /** Turned outward to follow the curve of the face. */
  readonly rotationY: number;
  readonly scale: Vec3;
}

/**
 * Where everything on a face goes, in head space, for one appearance: the
 * sculpted head itself, both eyes seated in their sockets, the brows above
 * them and the mouth. Right-side features (+x) are given; the left ones
 * mirror them.
 */
export interface FaceLayout {
  readonly head: HeadField;
  readonly rightEye: EyePlacement;
  readonly leftEye: EyePlacement;
  /** The eye sockets' centres (the glasses are hung from these). */
  readonly eyeSocketX: number;
  readonly eyeSocketY: number;
  /** How far an eye reaches from its socket's centre (its style's extent × its size). */
  readonly eyeReach: number;
  /** The furthest forward any part of an eye reaches. */
  readonly eyeFrontZ: number;
  /** Points along the right brow, inner end first, on the face. */
  readonly rightBrow: readonly Vec3[];
  /** The centre of the mouth, on the face. */
  readonly mouth: Vec3;
  /** The depth of the face's front surface at `(x, y)`. */
  readonly surfaceZ: (x: number, y: number) => number;
}

/**
 * How much shallower than round an eye is drawn: a full sphere of an eye
 * stands out of the face like a marble, so eyes are flattened front to back
 * and set into their sockets instead.
 */
export const EYE_DEPTH_SCALE: number = 0.55;
/** How far an eye's front stands proud of the face around its socket. */
export const EYE_PROUD: number = 0.014;
/** The least gap kept between an eye and the bridge of the nose. */
const EYE_BRIDGE_GAP: number = 0.035;
/** How much bigger than the eye its socket is carved. */
const EYE_SOCKET_MARGIN: number = 0.025;
/** How much of the face's curve the eyes turn to follow. */
const EYE_YAW_FOLLOW: number = 0.65;

// The brows are short, soft arcs set well up over the eyes
const BROW_GAP: number = 0.07;
const BROW_ARCH: number = 0.024;
const BROW_POINTS: number = 7;
/** How far the brows sit off the skin (so they never z-fight it). */
export const BROW_LIFT: number = 0.008;

/** The mouth, small and close under the nose. */
export const MOUTH_Y: number = -0.29;

/** Lay out a face; pure, and memoized by callers per appearance. */
export function createFaceLayout(input: FaceLayoutInput): FaceLayout {
  const { features, eyeSize } = input;
  const eyeStyle = getEyeStyle(input.eyeType);
  const eyeReach: number = eyeStyle.extent * eyeSize;
  const eyeSocketX: number = Math.max(
    EYE_SOCKET_X * features.eyeSpacing,
    eyeReach + EYE_BRIDGE_GAP,
  );
  const eyeSocketY: number = EYE_SOCKET_Y;

  const head: HeadField = createHeadField({
    chinStyle: features.chinStyle,
    cheekbones: features.cheekbones,
    noseStyle: features.noseStyle,
    noseSize: features.noseSize,
    eyeSocketX,
    eyeSocketY,
    eyeSocketRadius: eyeReach + EYE_SOCKET_MARGIN,
  });
  const surfaceZ = (x: number, y: number): number => findFaceSurfaceZ(head.field, x, y);

  // The eye is seated against the face as it was before the socket was
  // carved, standing just proud of it
  const seatZ: number = findFaceSurfaceZ(head.faceField, eyeSocketX, eyeSocketY);
  const [nx, , nz] = fieldNormal(head.faceField, eyeSocketX, eyeSocketY, seatZ);
  const rotationY: number = Math.atan2(nx, nz) * EYE_YAW_FOLLOW;
  const eyeDepth: number = EYE_FRONT_Z * eyeSize * EYE_DEPTH_SCALE;
  const eyeCenterZ: number = seatZ + EYE_PROUD - eyeDepth;
  const scale: Vec3 = [eyeSize, eyeSize, eyeSize * EYE_DEPTH_SCALE];
  const rightEye: EyePlacement = {
    position: [eyeSocketX, eyeSocketY, eyeCenterZ],
    rotationY,
    scale,
  };
  const leftEye: EyePlacement = {
    position: [-eyeSocketX, eyeSocketY, eyeCenterZ],
    rotationY: -rotationY,
    scale,
  };

  const browY: number = eyeSocketY + eyeReach + BROW_GAP;
  const browHalfLength: number = Math.max(0.08, eyeReach * 0.55);
  const rightBrow: Vec3[] = [];
  for (let index = 0; index < BROW_POINTS; index++) {
    const t: number = index / (BROW_POINTS - 1);
    const x: number = eyeSocketX - browHalfLength + 2 * browHalfLength * t;
    // Arched over the eye, the inner end set a little lower
    const y: number = browY + BROW_ARCH * Math.sin(Math.PI * t) - 0.012 * (1 - t);
    rightBrow.push([x, y, surfaceZ(x, y) + BROW_LIFT]);
  }

  return {
    head,
    rightEye,
    leftEye,
    eyeSocketX,
    eyeSocketY,
    eyeReach,
    eyeFrontZ: seatZ + EYE_PROUD + 0.03 * eyeSize,
    rightBrow,
    mouth: [0, MOUTH_Y, surfaceZ(0, MOUTH_Y)],
    surfaceZ,
  };
}
