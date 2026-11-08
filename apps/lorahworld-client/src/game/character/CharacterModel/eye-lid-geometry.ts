import { BufferAttribute, BufferGeometry, SphereGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EYE_RADIUS } from "./eye-layout";
import { createTaperedTubeGeometry } from "./face/tube-geometry";
import type { Vec3 } from "./face/sdf";

/**
 * Eyelids, in unit eye space (see `eye-layout.ts`): the skin-coloured
 * upper lid drawn over the top of an eye, and the dark lash line along its
 * edge — thin on a plain eye, a bold liner with lashes flicking out at the
 * outer corner on the `lashes` style. The lid is a cap of a shell just
 * outside the eyeball, iris, pupil and catchlights (all on shells round
 * the eye's centre), so it hides the top of them without cutting into
 * them; the lash line lies on a shell just outside the lid, covering its
 * edge. The lid is cut by a plane tilted back from the horizontal
 * (`LID_TILT`), so seen from the front its edge arches — highest over the
 * middle of the eye, curving down to the corners — like a drawn upper lid
 * rather than a flat, sleepy line. Both are authored for the eye on the +x side (`Eyes` mirrors the
 * lash line on the other eye so its flick points outward), and an oval
 * eye squashes them with its eyeball (`shape`).
 */

/** The lid's shell: outside the eyeball, iris, pupil and the catchlights' lift. */
export const EYE_LID_RADIUS: number = EYE_RADIUS + 0.028;
/** The lash line's shell, just outside the lid. */
const LASH_LINE_RADIUS: number = EYE_LID_RADIUS + 0.004;
/**
 * How far the lid's cut leans back from the horizontal (radians): what
 * arches its edge. Steep, so the edge curves round like the top of the eye
 * itself — a straight-across lid reads as drowsy.
 */
export const LID_TILT: number = 0.85;
/** How far below the lid's edge the lash line reaches, covering the seam (polar angle). */
const LASH_LINE_OVERLAP: number = 0.02;
/** How far round the eye the lash line runs either side of the front (azimuth): on past the eye's visible edge. */
const LASH_LINE_REACH: number = 1.35;
const LASH_LINE_STEPS: number = 36;
const LASH_ROOT_RADIUS: number = 0.018;
/** Where a lash starts rounding off into its end. */
const LASH_ROUND_START: number = 0.7;
/** A lash's radius just before its rounded end: a soft flick, not a thorn. */
const LASH_END_RADIUS: number = 0.011;

/** How an eye is squashed (the oval's eyeball is narrow and tall); round is `{ x: 1, y: 1 }`. */
export interface EyeShape {
  readonly x: number;
  readonly y: number;
}

const ROUND: EyeShape = { x: 1, y: 1 };

/** How a lash line is drawn. */
export interface LashLineStyle {
  /** Its thickness (polar angle) at the inner corner and at the outer one. */
  readonly innerThickness: number;
  readonly outerThickness: number;
  /** Lashes flicking out of it: where (azimuth from the front toward the outer corner) and how long. */
  readonly lashes: readonly { readonly at: number; readonly length: number }[];
}

/** The plain eye's lash line: a fine dark line along the lid, a little fuller outward. */
export const THIN_LASH_LINE: LashLineStyle = {
  innerThickness: 0.025,
  outerThickness: 0.06,
  lashes: [],
};

/** The `lashes` style's: a bold liner thickening outward, with two lashes flicking out. */
export const BOLD_LASH_LINE: LashLineStyle = {
  innerThickness: 0.05,
  outerThickness: 0.17,
  lashes: [
    { at: 0.85, length: 0.05 },
    { at: 0.6, length: 0.04 },
  ],
};

function smoothstep(value: number): number {
  const t: number = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

/**
 * A point on the shell `radius` in the lid's frame — `polar` down from the
 * lid's axis (up, leaning back by `LID_TILT`), `around` it from the front
 * toward +x — turned into the eye's frame.
 */
function onShell(radius: number, polar: number, around: number): Vec3 {
  const x: number = radius * Math.sin(polar) * Math.sin(around);
  const y: number = radius * Math.cos(polar);
  const z: number = radius * Math.sin(polar) * Math.cos(around);
  const cos: number = Math.cos(LID_TILT);
  const sin: number = Math.sin(LID_TILT);
  return [x, y * cos + z * sin, -y * sin + z * cos];
}

/**
 * The polar angle (in the lid's frame, on the shell `radius`) of the lid's
 * edge where it crosses the front of the eye at height `edgeY`.
 */
function edgePolarAt(radius: number, edgeY: number): number {
  const z: number = Math.sqrt(Math.max(0, radius * radius - edgeY * edgeY));
  // The lid's axis is up, leaning back: (0, cos, -sin)
  return Math.acos(
    Math.min(1, Math.max(-1, (edgeY * Math.cos(LID_TILT) - z * Math.sin(LID_TILT)) / radius)),
  );
}

/**
 * The upper lid: the lid shell's cap over the top of the eye, its edge
 * crossing the front of the eye at `edgeY` (unit eye space, before `shape`
 * squashes it) and arching down to the corners. A negative edge droops
 * past the middle of the eye (the sleepy style).
 */
export function createUpperLidGeometry(edgeY: number, shape: EyeShape = ROUND): BufferGeometry {
  const polar: number = edgePolarAt(EYE_LID_RADIUS, edgeY);
  return new SphereGeometry(EYE_LID_RADIUS, 32, 14, 0, Math.PI * 2, 0, polar)
    .rotateX(-LID_TILT)
    .scale(shape.x, shape.y, 1);
}

/** A lash line's thickness at `around`: thickest toward the outer corner, tapering to a point at the inner one. */
export function lashLineThickness(style: LashLineStyle, around: number): number {
  const outward: number = (around + LASH_LINE_REACH) / (2 * LASH_LINE_REACH);
  const innerTaper: number = smoothstep(outward / 0.15);
  return (
    (style.innerThickness + (style.outerThickness - style.innerThickness) * smoothstep(outward)) *
    innerTaper
  );
}

function createLashBandGeometry(edgePolar: number, style: LashLineStyle): BufferGeometry {
  const lower: number = edgePolar + LASH_LINE_OVERLAP;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let step = 0; step <= LASH_LINE_STEPS; step++) {
    const around: number = -LASH_LINE_REACH + (2 * LASH_LINE_REACH * step) / LASH_LINE_STEPS;
    const upper: number = lower - LASH_LINE_OVERLAP - Math.max(0.002, lashLineThickness(style, around));
    positions.push(...onShell(LASH_LINE_RADIUS, lower, around), ...onShell(LASH_LINE_RADIUS, upper, around));
  }
  for (let step = 0; step < LASH_LINE_STEPS; step++) {
    const a: number = step * 2;
    // Wound to face out of the eye (away from its centre)
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A lash's radius along it (`t` 0 at the root): easing in from the root,
 * then rounding off over its last stretch like the end of a brush stroke.
 */
export function lashRadius(t: number): number {
  const taper: number = LASH_ROOT_RADIUS + (LASH_END_RADIUS - LASH_ROOT_RADIUS) * Math.min(1, t / LASH_ROUND_START);
  if (t <= LASH_ROUND_START) {
    return taper;
  }
  const end: number = (t - LASH_ROUND_START) / (1 - LASH_ROUND_START);
  return taper * Math.sqrt(Math.max(0.04, 1 - end * end));
}

/** One lash: rooted on the lash line, curling up and out toward the outer corner, its end rounded. */
function createLashGeometry(edgePolar: number, style: LashLineStyle, at: number, length: number): BufferGeometry {
  const polar: number = edgePolar - lashLineThickness(style, at) / 2;
  const root: Vec3 = onShell(LASH_LINE_RADIUS + LASH_ROOT_RADIUS * 0.6, polar, at);
  const out: number = Math.hypot(root[0], root[1]);
  const outward: readonly [number, number] = [root[0] / out, root[1] / out];
  const point = (share: number, lift: number): Vec3 => [
    root[0] + (outward[0] * 0.5 + 0.6 * share) * length * share * 1.3,
    root[1] + (outward[1] * 0.5 + 0.55 * share) * length * share * 1.3,
    root[2] + lift,
  ];
  return createTaperedTubeGeometry([root, point(0.35, 0.005), point(0.7, 0.01), point(1, 0.012)], {
    radius: lashRadius,
    flatten: 0.6,
    lengthSegments: 12,
    radialSegments: 8,
  });
}

/**
 * The lash line along a lid whose edge is at `edgeY` (as for
 * {@link createUpperLidGeometry}), with its lashes, as one geometry.
 */
export function createLashLineGeometry(
  edgeY: number,
  style: LashLineStyle,
  shape: EyeShape = ROUND,
): BufferGeometry {
  const edgePolar: number = edgePolarAt(LASH_LINE_RADIUS, edgeY);
  const parts: BufferGeometry[] = [
    createLashBandGeometry(edgePolar, style),
    ...style.lashes.map((lash) => createLashGeometry(edgePolar, style, lash.at, lash.length)),
  ];
  const merged = mergeGeometries(parts, false);
  for (const part of parts) {
    part.dispose();
  }
  if (!merged) {
    throw new Error("Failed to merge the lash line!");
  }
  return merged.scale(shape.x, shape.y, 1);
}
