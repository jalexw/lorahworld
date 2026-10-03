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
import {
  BOLD_LASH_LINE,
  createLashLineGeometry,
  createUpperLidGeometry,
  EYE_LID_RADIUS,
  THIN_LASH_LINE,
  type EyeShape,
  type LashLineStyle,
} from "./eye-lid-geometry";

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
  /**
   * The eyeball. Coloured with the appearance's eye colour — unless the
   * style has an `iris`, in which case the eyeball is the white of the eye
   * (the sclera) and the iris carries the eye colour.
   */
  readonly getEyeGeometry: () => BufferGeometry;
  /** The pupil, drawn black and placed at `pupilZ` along the eye's +z. */
  readonly getPupilGeometry: () => BufferGeometry;
  /**
   * An iris in the appearance's eye colour, placed at `iris.z`, drawn over
   * a white eyeball and under the pupil — so the pupil reads as a pupil in
   * a coloured iris rather than a bead on a coloured ball. Styles that leave
   * it out (the cat's slit-pupilled yellow eye, the star and heart novelty
   * eyes) keep the whole eyeball in the eye colour. An iris style also
   * gets a catchlight: a small white glint on the upper edge of the pupil.
   */
  readonly iris?: {
    readonly getGeometry: () => BufferGeometry;
    readonly z: number;
  };
  /**
   * Where the pupil's centre sits. Chosen so the pupil pokes out past the
   * eyeball's front (`EYE_FRONT_Z`) rather than hiding inside it — the
   * registry's test pins that for every style.
   */
  readonly pupilZ: number;
  /**
   * An optional skin-coloured upper eyelid drawn over the top of the
   * eyeball, in the same unit eye space (see `eye-lid-geometry.ts`): every
   * iris style has one, and the sleepy one droops past the middle.
   */
  readonly getLidGeometry?: () => BufferGeometry;
  /**
   * An optional dark lash line along the lid's edge (with lashes, on the
   * `lashes` style), in the same unit eye space, authored for the eye on
   * the +x side: the other eye draws it mirrored, so the lashes flick
   * outward on both.
   */
  readonly getLinerGeometry?: () => BufferGeometry;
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

/** Pupil radius of the cat's slit eye. */
const CAT_PUPIL_RADIUS: number = 0.09;

/**
 * The layered round eye: the white eyeball, a coloured iris and a big
 * black pupil, each a cap of a shell just outside the one beneath —
 * concentric, so they never cut into each other and z-fight where they
 * meet (an eye is flattened front to back, so two intersecting spheres
 * met at a shallow, speckled seam). Drawn the way a cute character's eyes
 * are: the iris fills most of the eye, so only a rim of white shows, and
 * the pupil fills half the iris. The pupil stays on the surface however
 * large the eye is scaled.
 */
const IRIS_SHELL: number = 0.004;
const PUPIL_SHELL: number = 0.008;
/** How far round the eyeball the iris and the pupil reach (polar angles from the front). */
const IRIS_ANGLE: number = 0.87;
const PUPIL_ANGLE: number = 0.41;

/**
 * A cap of the sphere `radius` round the eye's centre, facing +z and
 * reaching `angle` from the front, squashed like the eyeball it lies on.
 */
function createEyeCapGeometry(
  radius: number,
  angle: number,
  scale: { readonly x: number; readonly y: number } = { x: 1, y: 1 },
): BufferGeometry {
  return new SphereGeometry(radius, 32, 10, 0, Math.PI * 2, 0, angle)
    .rotateX(Math.PI / 2)
    .scale(scale.x, scale.y, 1);
}

/**
 * One white glint on an iris-style eye, in unit eye space: its radius and
 * its offset from the eye's centre.
 */
export interface EyeHighlight {
  readonly radius: number;
  readonly x: number;
  readonly y: number;
}

/**
 * The catchlights every iris-style eye shares — the sparkle that makes a
 * cute character's eyes shine: a big glint up and toward the character's
 * left on the pupil's edge (just clear of the upper lid), as if lit from
 * over the viewer's left shoulder, and a small one low on the opposite
 * side. The same offsets for
 * both eyes, as a drawn character's glints are. The first is the main one.
 */
export const EYE_HIGHLIGHTS: readonly [EyeHighlight, ...EyeHighlight[]] = [
  { radius: 0.036, x: -0.042, y: 0.028 },
  { radius: 0.018, x: 0.042, y: -0.05 },
];
/** How far past the pupil's front the catchlights poke. */
export const EYE_HIGHLIGHT_LIFT: number = 0.012;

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

/**
 * Where the upper lid's edge crosses the middle of an open eye (unit eye
 * space; it curves down toward the corners): a crescent over the top of
 * the eye, just catching the top of the iris, so the eye reads as lidded
 * but wide awake — lower, and it looks heavy-lidded.
 */
const OPEN_LID_EDGE_Y: number = 0.7 * EYE_RADIUS;

/** An eye's upper lid and its lash line, built once and shared. */
function lidded(
  edgeY: number,
  lashLine: LashLineStyle,
  shape?: EyeShape,
): Pick<EyeStyleDefinition, "getLidGeometry" | "getLinerGeometry"> {
  return {
    getLidGeometry: memoizeGeometry(() => createUpperLidGeometry(edgeY, shape)),
    getLinerGeometry: memoizeGeometry(() => createLashLineGeometry(edgeY, lashLine, shape)),
  };
}

const roundEye: EyeStyleDefinition = {
  id: "round",
  extent: EYE_RADIUS,
  getEyeGeometry: memoizeGeometry(() => new SphereGeometry(EYE_RADIUS, 32, 16)),
  iris: {
    getGeometry: memoizeGeometry(() =>
      createEyeCapGeometry(EYE_RADIUS + IRIS_SHELL, IRIS_ANGLE),
    ),
    z: 0,
  },
  getPupilGeometry: memoizeGeometry(() =>
    createEyeCapGeometry(EYE_RADIUS + PUPIL_SHELL, PUPIL_ANGLE),
  ),
  pupilZ: 0,
  ...lidded(OPEN_LID_EDGE_Y, THIN_LASH_LINE),
};

/** An upright almond: narrower than the round eye and a little taller. */
const OVAL_EYE_SCALE = { x: 0.78, y: 1.3, z: 1 } as const;

const ovalEye: EyeStyleDefinition = {
  id: "oval",
  extent: EYE_RADIUS * OVAL_EYE_SCALE.y,
  getEyeGeometry: memoizeGeometry(() =>
    new SphereGeometry(EYE_RADIUS, 32, 16).scale(
      OVAL_EYE_SCALE.x,
      OVAL_EYE_SCALE.y,
      OVAL_EYE_SCALE.z,
    ),
  ),
  // The iris and pupil are tall ovals too, lying on the oval eyeball
  iris: {
    getGeometry: memoizeGeometry(() =>
      createEyeCapGeometry(EYE_RADIUS + IRIS_SHELL, IRIS_ANGLE, OVAL_EYE_SCALE),
    ),
    z: 0,
  },
  getPupilGeometry: memoizeGeometry(() =>
    createEyeCapGeometry(EYE_RADIUS + PUPIL_SHELL, PUPIL_ANGLE, OVAL_EYE_SCALE),
  ),
  pupilZ: 0,
  ...lidded(OPEN_LID_EDGE_Y, THIN_LASH_LINE, OVAL_EYE_SCALE),
};

const STAR_OUTER_RADIUS: number = 0.23;
const STAR_INNER_RADIUS: number = 0.105;

const starEye: EyeStyleDefinition = {
  id: "star",
  extent: STAR_OUTER_RADIUS,
  getEyeGeometry: memoizeGeometry(() =>
    extrudeFlatEye(createStarShape(STAR_OUTER_RADIUS, STAR_INNER_RADIUS)),
  ),
  getPupilGeometry: memoizeGeometry(() => new SphereGeometry(0.063, 16, 12)),
  pupilZ: EYE_FRONT_Z - 0.023,
};

const HEART_WIDTH: number = 0.41;
const HEART_HEIGHT: number = 0.39;

const heartEye: EyeStyleDefinition = {
  id: "heart",
  extent: HEART_WIDTH / 2,
  getEyeGeometry: memoizeGeometry(() =>
    extrudeFlatEye(createHeartShape(HEART_WIDTH, HEART_HEIGHT)),
  ),
  getPupilGeometry: memoizeGeometry(() => new SphereGeometry(0.063, 16, 12)),
  pupilZ: EYE_FRONT_Z - 0.023,
};

/** A round eyeball with a tall, narrow slit for a pupil. */
const catEye: EyeStyleDefinition = {
  id: "cat",
  extent: EYE_RADIUS * 1.1,
  getEyeGeometry: memoizeGeometry(() =>
    new SphereGeometry(EYE_RADIUS, 24, 16).scale(1, 1.1, 1),
  ),
  getPupilGeometry: memoizeGeometry(() =>
    new SphereGeometry(CAT_PUPIL_RADIUS, 16, 12).scale(0.35, 1.35, 0.7),
  ),
  pupilZ: 0.14,
};

const SQUARE_EYE_SIZE: number = 0.31;
/** Square eyes bury their back inside the head like the flat styles. */
const SQUARE_EYE_DEPTH: number = FLAT_EYE_DEPTH;
/** The coloured square inside the white one, and the black one inside that. */
const SQUARE_IRIS_SIZE: number = 0.23;
const SQUARE_IRIS_DEPTH: number = 0.05;
const SQUARE_PUPIL_SIZE: number = 0.13;
const SQUARE_PUPIL_DEPTH: number = 0.05;

/**
 * Blocky, pixel-art eyes: a white cube eyeball, a smaller coloured cube
 * iris on its front and a smaller black cube pupil on that, each stepping
 * a little further out.
 */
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
  iris: {
    getGeometry: memoizeGeometry(
      () => new BoxGeometry(SQUARE_IRIS_SIZE, SQUARE_IRIS_SIZE, SQUARE_IRIS_DEPTH),
    ),
    // Its front lands 0.02 past the eyeball's
    z: EYE_FRONT_Z + 0.02 - SQUARE_IRIS_DEPTH / 2,
  },
  getPupilGeometry: memoizeGeometry(
    () => new BoxGeometry(SQUARE_PUPIL_SIZE, SQUARE_PUPIL_SIZE, SQUARE_PUPIL_DEPTH),
  ),
  // ...and the pupil's 0.02 past the iris's
  pupilZ: EYE_FRONT_Z + 0.04 - SQUARE_PUPIL_DEPTH / 2,
};

/**
 * Where the sleepy lid's edge sits: drooping just past the eye's middle,
 * leaving the lower half of the pupil showing.
 */
const SLEEPY_LID_EDGE_Y: number = -EYE_LID_RADIUS * Math.sin(0.12);

/** A round eye half hidden under a drooping, skin-coloured lid. */
const sleepyEye: EyeStyleDefinition = {
  id: "sleepy",
  extent: EYE_LID_RADIUS,
  getEyeGeometry: roundEye.getEyeGeometry,
  iris: roundEye.iris,
  getPupilGeometry: roundEye.getPupilGeometry,
  pupilZ: roundEye.pupilZ,
  ...lidded(SLEEPY_LID_EDGE_Y, THIN_LASH_LINE),
};

/**
 * The round eye with a bold dark liner along its lid, thickening toward
 * the outer corner where two lashes flick up and out (see
 * `eye-lid-geometry.ts`) — the big, doll-like eyes of a cute character.
 */
const lashesEye: EyeStyleDefinition = {
  id: "lashes",
  extent: EYE_RADIUS,
  getEyeGeometry: roundEye.getEyeGeometry,
  iris: roundEye.iris,
  getPupilGeometry: roundEye.getPupilGeometry,
  pupilZ: roundEye.pupilZ,
  ...lidded(OPEN_LID_EDGE_Y, BOLD_LASH_LINE),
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
  lashes: lashesEye,
};

export function getEyeStyle(eyeType: EyeType): EyeStyleDefinition {
  return EYE_STYLE_REGISTRY[eyeType];
}

const highlightGeometries = new Map<number, BufferGeometry>();

/** A catchlight's glint (one geometry per size, shared by every eye). */
export function getEyeHighlightGeometry(highlight: EyeHighlight): BufferGeometry {
  let geometry: BufferGeometry | undefined = highlightGeometries.get(highlight.radius);
  if (!geometry) {
    geometry = new SphereGeometry(highlight.radius, 12, 8);
    highlightGeometries.set(highlight.radius, geometry);
  }
  return geometry;
}

/**
 * Where an iris style's catchlight sits: at its offset on the pupil,
 * poking `EYE_HIGHLIGHT_LIFT` past the pupil's front so it is never buried.
 */
export function getEyeHighlightPosition(
  style: EyeStyleDefinition,
  highlight: EyeHighlight,
): [number, number, number] {
  const pupil = style.getPupilGeometry();
  pupil.computeBoundingBox();
  const pupilFront: number = style.pupilZ + (pupil.boundingBox?.max.z ?? 0);
  return [highlight.x, highlight.y, pupilFront + EYE_HIGHLIGHT_LIFT - highlight.radius];
}

/** The styles in the order the schema lists them (the editor's button order). */
export const EYE_STYLES: readonly EyeStyleDefinition[] = validEyeTypes.map(
  (eyeType: EyeType): EyeStyleDefinition => EYE_STYLE_REGISTRY[eyeType],
);

export default EYE_STYLE_REGISTRY;
