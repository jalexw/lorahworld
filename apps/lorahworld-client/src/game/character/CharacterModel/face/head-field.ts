import type { ChinStyle, NoseStyle } from "@lorahworld/common/player";
import { HEAD_RADIUS } from "../hair-geometry";
import { CHIN_STYLE_REGISTRY, type ChinPrimitive } from "./chin-styles";
import { createCheekFeatures } from "./cheek-features";
import { findFaceSurfaceZ, fieldNormal } from "./head-surface";
import { createNoseField } from "./nose-field";
import {
  ellipsoidFeature,
  roundedBoxFeature,
  sphereFeature,
  withFeatures,
  type FeaturedField,
  type HeadFeature,
} from "./head-features";
import { smoothIntersect, type DistanceField, type Vec3 } from "./sdf";

/** Everything about an appearance the shape of the head depends on. */
export interface HeadShapeParams {
  readonly chinStyle: ChinStyle;
  /** 0 = soft, full cheeks; 1 = high, sculpted cheekbones over hollows. */
  readonly cheekbones: number;
  readonly noseStyle: NoseStyle;
  readonly noseSize: number;
  /** The right eye's socket centre (the left one mirrors it). */
  readonly eyeSocketX: number;
  readonly eyeSocketY: number;
  /** How big a socket to carve: the eye's reach from its centre. */
  readonly eyeSocketRadius: number;
}

/**
 * A sculpted head: its whole field, and the face's field before the eye
 * sockets were carved (the surface the eyes are seated against).
 */
export interface HeadField {
  readonly field: FeaturedField;
  readonly faceField: FeaturedField;
}

/**
 * Nothing about the face reaches above this height (the eye sockets' blend
 * is the highest): above it the head is exactly the cranium sphere the hair
 * and hats are fitted to. The head test pins it.
 */
export const HEAD_FEATURES_TOP_Y: number = 0.42;

/**
 * The jaw starts narrowing below this height — low, under the full cheeks,
 * so the face stays round and wide down to the chin.
 */
const JAW_TAPER_START_Y: number = -0.12;
/** Depth of the chin's lowest point, where the jaw line under it starts. */
const CHIN_Z: number = 0.38;
/** How steeply the jaw line under the chin rises toward the neck. */
const JAW_LINE_SLOPE: number = 0.34;
const JAW_LINE_NORMAL_LENGTH: number = Math.hypot(1, JAW_LINE_SLOPE);
/** How rounded the corner where the face meets the jaw line is (soft and round). */
const JAW_LINE_BLEND: number = 0.22;

/** The slight forward swell of the mouth over the teeth. */
const MUZZLE_RADII: Vec3 = [0.22, 0.12, 0.14];
const MUZZLE_Y: number = -0.29;
const MUZZLE_BULGE: number = 0.025;
const MUZZLE_BLEND: number = 0.12;

/** How deep the eye sockets are carved below the face. */
export const EYE_SOCKET_DEPTH: number = 0.03;
const EYE_SOCKET_BLEND: number = 0.06;

function chinFeature(op: HeadFeature["op"], primitive: ChinPrimitive): HeadFeature {
  return primitive.kind === "ellipsoid"
    ? ellipsoidFeature(op, primitive.center, primitive.radii, primitive.blend)
    : roundedBoxFeature(op, primitive.center, primitive.halfSize, primitive.rounding, primitive.blend);
}

/**
 * The skull: the head sphere (radius 0.7, which the hair and hats are
 * fitted to and which this never grows past above the cheekbones) with its
 * lower half narrowed into a jaw and cut underneath by the jaw line, plus
 * the chin style's own shapes.
 */
function createSkullField(chinStyle: ChinStyle): DistanceField {
  const chin = CHIN_STYLE_REGISTRY[chinStyle];
  const taperSpan: number = JAW_TAPER_START_Y - chin.chinY;
  const jaw: DistanceField = (x: number, y: number, z: number): number => {
    let width: number = 1;
    if (y < JAW_TAPER_START_Y) {
      const t: number = Math.min(1, (JAW_TAPER_START_Y - y) / taperSpan);
      width = 1 - chin.jawTaper * Math.pow(t, chin.jawCurve);
    }
    const wx: number = x / width;
    const cranium: number = Math.sqrt(wx * wx + y * y + z * z) - HEAD_RADIUS;
    if (y > 0) {
      // (the jaw line is far below)
      return cranium;
    }
    const jawLine: number =
      (chin.chinY + (CHIN_Z - z) * JAW_LINE_SLOPE - y) / JAW_LINE_NORMAL_LENGTH;
    return smoothIntersect(cranium, jawLine, JAW_LINE_BLEND);
  };
  return withFeatures(jaw, [
    ...chin.add.map((primitive) => chinFeature("add", primitive)),
    ...chin.carve.map((primitive) => chinFeature("carve", primitive)),
  ]);
}

/** Mirror a right-side direction onto the left. */
function mirrored(direction: Vec3): Vec3 {
  return [-direction[0], direction[1], direction[2]];
}

/**
 * The whole head for one appearance, built up in layers so each feature is
 * seated on the surface beneath it: skull and chin, cheekbones (and the soft
 * cheeks or the hollows under them), the swell of the mouth, then the eye
 * sockets.
 */
export function createHeadField(params: HeadShapeParams): HeadField {
  const skull: DistanceField = createSkullField(params.chinStyle);
  const cheeked: DistanceField = withFeatures(
    skull,
    createCheekFeatures(skull, params.cheekbones),
  );

  const muzzleZ: number =
    findFaceSurfaceZ(cheeked, 0, MUZZLE_Y) - MUZZLE_RADII[2] + MUZZLE_BULGE;
  const muzzleCenter: Vec3 = [0, MUZZLE_Y, muzzleZ];
  const muzzled: DistanceField = withFeatures(cheeked, [
    ellipsoidFeature("add", muzzleCenter, MUZZLE_RADII, MUZZLE_BLEND),
  ]);

  const nose = createNoseField(params.noseStyle, params.noseSize, (x, y) =>
    findFaceSurfaceZ(muzzled, x, y),
  );
  const faceField: FeaturedField = withFeatures(muzzled, [
    {
      op: "add",
      blend: nose.blend,
      boundCenter: nose.boundCenter,
      boundRadius: nose.boundRadius,
      distance: nose.field,
    },
  ]);

  const socketRadius: number = params.eyeSocketRadius;
  const socketZ: number = findFaceSurfaceZ(faceField, params.eyeSocketX, params.eyeSocketY);
  const [nx, ny, nz] = fieldNormal(faceField, params.eyeSocketX, params.eyeSocketY, socketZ);
  const socketOffset: number = socketRadius - EYE_SOCKET_DEPTH;
  const rightSocket: Vec3 = [
    params.eyeSocketX + nx * socketOffset,
    params.eyeSocketY + ny * socketOffset,
    socketZ + nz * socketOffset,
  ];
  const leftSocket: Vec3 = mirrored(rightSocket);

  const field: FeaturedField = withFeatures(faceField, [
    sphereFeature("carve", rightSocket, socketRadius, EYE_SOCKET_BLEND),
    sphereFeature("carve", leftSocket, socketRadius, EYE_SOCKET_BLEND),
  ]);

  return { field, faceField };
}
