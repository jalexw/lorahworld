import type { EyeType } from "@lorahworld/common/player";
import { validEyeTypes } from "@lorahworld/common/player";
import {
  BoxGeometry,
  BufferGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
} from "three";
import { EYE_FRONT_Z, EYE_RADIUS } from "./eye-layout";

/**
 * How one eye style is drawn. Geometry is authored in unit eye space (see
 * `eye-layout.ts`): centred on the socket, facing +z, for an eye of size 1.
 *
 * Builders are memoized: one geometry per style is shared by every character
 * wearing it, so the meshes rendering them opt out of react-three-fiber's
 * unmount disposal (`dispose={null}`).
 */
export interface EyeStyleDefinition {
  readonly id: EyeType;
  /** The eyeball, coloured with the appearance's eye colour. */
  readonly getEyeGeometry: () => BufferGeometry;
  /** The pupil, drawn black and placed at `pupilZ` along the eye's +z. */
  readonly getPupilGeometry: () => BufferGeometry;
  /**
   * Where the pupil's centre sits. Chosen so the pupil pokes out past the
   * eyeball's front (`EYE_FRONT_Z`) rather than hiding inside it — the
   * registry's test pins that for every style.
   */
  readonly pupilZ: number;
  /**
   * An optional skin-coloured eyelid drawn over the eyeball (a half-closed
   * eye), in the same unit eye space.
   */
  readonly getLidGeometry?: () => BufferGeometry;
  /**
   * How far the eyeball reaches sideways or up from the socket centre — the
   * radius of the smallest circle enclosing it, seen from the front. The
   * glasses frames are sized from it so a lens ring clears the eye.
   */
  readonly extent: number;
}

function memoizeGeometry(build: () => BufferGeometry): () => BufferGeometry {
  let cached: BufferGeometry | null = null;

  return function getGeometry(): BufferGeometry {
    cached ??= build();
    return cached;
  };
}

/** How far the eyeball's flat styles are pushed back into the head so their back faces never show. */
const FLAT_EYE_BACK_Z: number = -0.08;

/** Depth of the extruded flat styles (star, heart), from the buried back to `EYE_FRONT_Z`. */
const FLAT_EYE_DEPTH: number = EYE_FRONT_Z - FLAT_EYE_BACK_Z;

/** Pupil radius of the plain round eye; the other styles scale from it. */
const ROUND_PUPIL_RADIUS: number = 0.08;

/**
 * Extrude a flat outline toward +z so its front face lands exactly on
 * `EYE_FRONT_Z`, centred on the socket.
 */
function extrudeFlatEye(shape: Shape, depth: number = FLAT_EYE_DEPTH): BufferGeometry {
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 8,
  });
  // `center()` moves the extrusion's z-midpoint to the origin as well; put
  // the front face back on the eye plane afterwards.
  geometry.center();
  geometry.translate(0, 0, EYE_FRONT_Z - depth / 2);
  return geometry;
}

/** A five-pointed star with one point straight up. */
export function createStarShape(outerRadius: number, innerRadius: number): Shape {
  const shape = new Shape();
  const points: number = 5;

  for (let index = 0; index < points * 2; index++) {
    const radius: number = index % 2 === 0 ? outerRadius : innerRadius;
    const angle: number = Math.PI / 2 + (index * Math.PI) / points;
    const x: number = Math.cos(angle) * radius;
    const y: number = Math.sin(angle) * radius;

    if (index === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }

  shape.closePath();
  return shape;
}

/**
 * A heart, point down, roughly `width` across and `height` tall, centred
 * on the origin: two arcs for the lobes joined by straight edges down to
 * the point.
 */
export function createHeartShape(width: number, height: number): Shape {
  const shape = new Shape();
  const lobeRadius: number = width / 4;
  const lobeY: number = height / 2 - lobeRadius;
  const pointY: number = -height / 2;

  // Start at the notch between the lobes and walk clockwise: the left lobe's
  // arc from the notch over the top and down its outer side, the straight
  // edge to the point, back up the right side, and the right lobe's arc home.
  shape.moveTo(0, lobeY);
  shape.absarc(-lobeRadius, lobeY, lobeRadius, 0, Math.PI, false);
  shape.lineTo(0, pointY);
  shape.lineTo(2 * lobeRadius, lobeY);
  shape.absarc(lobeRadius, lobeY, lobeRadius, 0, Math.PI, false);
  shape.closePath();
  return shape;
}

const roundEye: EyeStyleDefinition = {
  id: "round",
  extent: EYE_RADIUS,
  getEyeGeometry: memoizeGeometry(() => new SphereGeometry(EYE_RADIUS, 12, 12)),
  getPupilGeometry: memoizeGeometry(
    () => new SphereGeometry(ROUND_PUPIL_RADIUS, 8, 8),
  ),
  pupilZ: 0.1,
};

/** An upright almond: narrower than the round eye and a little taller. */
const OVAL_EYE_SCALE = { x: 0.78, y: 1.3, z: 1 } as const;

const ovalEye: EyeStyleDefinition = {
  id: "oval",
  extent: EYE_RADIUS * OVAL_EYE_SCALE.y,
  getEyeGeometry: memoizeGeometry(() =>
    new SphereGeometry(EYE_RADIUS, 12, 12).scale(
      OVAL_EYE_SCALE.x,
      OVAL_EYE_SCALE.y,
      OVAL_EYE_SCALE.z,
    ),
  ),
  getPupilGeometry: memoizeGeometry(() =>
    new SphereGeometry(ROUND_PUPIL_RADIUS, 8, 8).scale(0.8, 1.1, 1),
  ),
  pupilZ: 0.1,
};

const STAR_OUTER_RADIUS: number = 0.2;
const STAR_INNER_RADIUS: number = 0.09;

const starEye: EyeStyleDefinition = {
  id: "star",
  extent: STAR_OUTER_RADIUS,
  getEyeGeometry: memoizeGeometry(() =>
    extrudeFlatEye(createStarShape(STAR_OUTER_RADIUS, STAR_INNER_RADIUS)),
  ),
  getPupilGeometry: memoizeGeometry(() => new SphereGeometry(0.055, 8, 8)),
  pupilZ: EYE_FRONT_Z - 0.02,
};

const HEART_WIDTH: number = 0.36;
const HEART_HEIGHT: number = 0.34;

const heartEye: EyeStyleDefinition = {
  id: "heart",
  extent: HEART_WIDTH / 2,
  getEyeGeometry: memoizeGeometry(() =>
    extrudeFlatEye(createHeartShape(HEART_WIDTH, HEART_HEIGHT)),
  ),
  getPupilGeometry: memoizeGeometry(() => new SphereGeometry(0.055, 8, 8)),
  pupilZ: EYE_FRONT_Z - 0.02,
};

/** A round eyeball with a tall, narrow slit for a pupil. */
const catEye: EyeStyleDefinition = {
  id: "cat",
  extent: EYE_RADIUS * 1.1,
  getEyeGeometry: memoizeGeometry(() =>
    new SphereGeometry(EYE_RADIUS, 12, 12).scale(1, 1.1, 1),
  ),
  getPupilGeometry: memoizeGeometry(() =>
    new SphereGeometry(ROUND_PUPIL_RADIUS, 8, 8).scale(0.35, 1.35, 0.7),
  ),
  pupilZ: 0.12,
};

const SQUARE_EYE_SIZE: number = 0.27;
/** Square eyes bury their back inside the head like the flat styles. */
const SQUARE_EYE_DEPTH: number = FLAT_EYE_DEPTH;
const SQUARE_PUPIL_SIZE: number = 0.11;
const SQUARE_PUPIL_DEPTH: number = 0.08;

/** Blocky, pixel-art eyes: a cube eyeball with a smaller cube pupil. */
const squareEye: EyeStyleDefinition = {
  id: "square",
  extent: SQUARE_EYE_SIZE / 2,
  getEyeGeometry: memoizeGeometry(() =>
    new BoxGeometry(SQUARE_EYE_SIZE, SQUARE_EYE_SIZE, SQUARE_EYE_DEPTH).translate(
      0,
      0,
      EYE_FRONT_Z - SQUARE_EYE_DEPTH / 2,
    ),
  ),
  getPupilGeometry: memoizeGeometry(
    () => new BoxGeometry(SQUARE_PUPIL_SIZE, SQUARE_PUPIL_SIZE, SQUARE_PUPIL_DEPTH),
  ),
  pupilZ: EYE_FRONT_Z,
};

/** The lid is a shell just outside the eyeball so it never z-fights it. */
const LID_RADIUS: number = EYE_RADIUS + 0.012;
/**
 * How far past the eye's equator the lid droops, as a polar angle: the lid
 * covers the top of the eyeball down to just below its centre line, leaving
 * the lower half of the pupil showing.
 */
const LID_DROOP: number = 0.12;

/** A round eye half hidden under a drooping, skin-coloured lid. */
const sleepyEye: EyeStyleDefinition = {
  id: "sleepy",
  extent: LID_RADIUS,
  getEyeGeometry: memoizeGeometry(() => new SphereGeometry(EYE_RADIUS, 12, 12)),
  getPupilGeometry: memoizeGeometry(
    () => new SphereGeometry(ROUND_PUPIL_RADIUS, 8, 8),
  ),
  pupilZ: 0.1,
  getLidGeometry: memoizeGeometry(
    () =>
      new SphereGeometry(
        LID_RADIUS,
        12,
        8,
        0,
        Math.PI * 2,
        0,
        Math.PI / 2 + LID_DROOP,
      ),
  ),
};

/**
 * Every eye style, keyed by the shared schema's ids. The `Record` keeps it
 * exhaustive: a new id in `validEyeTypes` is a type error here until it has
 * a definition.
 */
export const EYE_STYLE_REGISTRY: Readonly<Record<EyeType, EyeStyleDefinition>> = {
  round: roundEye,
  oval: ovalEye,
  star: starEye,
  heart: heartEye,
  cat: catEye,
  square: squareEye,
  sleepy: sleepyEye,
};

export function getEyeStyle(eyeType: EyeType): EyeStyleDefinition {
  return EYE_STYLE_REGISTRY[eyeType];
}

/** The styles in the order the schema lists them (the editor's button order). */
export const EYE_STYLES: readonly EyeStyleDefinition[] = validEyeTypes.map(
  (eyeType: EyeType): EyeStyleDefinition => EYE_STYLE_REGISTRY[eyeType],
);

export default EYE_STYLE_REGISTRY;
