import { BufferAttribute, BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EYE_RADIUS } from "./eye-layout";
import { createTaperedTubeGeometry } from "./face/tube-geometry";
import type { Vec3 } from "./face/sdf";

/**
 * The dark eyeliner and lashes of the `lashes` eye style, in unit eye
 * space (see `eye-layout.ts`), authored for the eye on the +x side: a band
 * lining the top of the eye from the inner corner (-x) over to the outer
 * corner (+x), thin at the inner end and thickening outward, and a
 * couple of lashes flicking up and out from the outer corner. `Eyes` mirrors it for
 * the other eye so its lashes flick outward too.
 *
 * The band lies on a shell just outside the eyeball, iris and pupil (all
 * caps of shells round the eye's centre), so it is drawn over the top of
 * them without cutting into them; its outer edge runs on past where the
 * eye meets the face, so the face's own edge round the eye is what shapes
 * the line.
 */

/** The shell the liner lies on: just outside the pupil's. */
export const LINER_RADIUS: number = EYE_RADIUS + 0.012;
/** The liner's outer edge, as a polar angle from the front of the eye. */
const LINER_OUTER_ANGLE: number = 0.98;
/** The liner's thickness (in polar angle) at the inner corner and the outer one. */
const LINER_INNER_THICKNESS: number = 0.08;
const LINER_OUTER_THICKNESS: number = 0.27;
/**
 * How far round the eye the liner runs, as an angle in the eye's plane
 * (0 = the outer corner, a quarter turn = the top): from just below the
 * outer corner to just below the inner one.
 */
const LINER_FROM: number = -0.22;
const LINER_TO: number = Math.PI + 0.12;
const LINER_STEPS: number = 40;

/** Where on the eye each lash grows from (angle in the eye's plane) and how long it is. */
export const LASHES: readonly { readonly at: number; readonly length: number }[] = [
  { at: 0.1, length: 0.05 },
  { at: 0.45, length: 0.04 },
];
const LASH_ROOT_ANGLE: number = 0.86;
const LASH_ROOT_RADIUS: number = 0.017;
const LASH_TIP_RADIUS: number = 0.004;

function smoothstep(value: number): number {
  const t: number = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

/** A point on the liner's shell at polar angle `polar` and in-plane angle `around`. */
function onShell(polar: number, around: number, radius: number = LINER_RADIUS): Vec3 {
  const ring: number = Math.sin(polar) * radius;
  return [ring * Math.cos(around), ring * Math.sin(around), Math.cos(polar) * radius];
}

/** The liner's thickness (polar angle) at `around`: thickest toward the outer corner. */
export function linerThickness(around: number): number {
  const towardOuter: number = 1 - (around - LINER_FROM) / (LINER_TO - LINER_FROM);
  // Tapering to a point at the inner end
  const innerTaper: number = smoothstep((LINER_TO - around) / 0.5);
  return (
    (LINER_INNER_THICKNESS +
      (LINER_OUTER_THICKNESS - LINER_INNER_THICKNESS) * smoothstep(towardOuter)) *
    innerTaper
  );
}

function createLinerBandGeometry(): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let step = 0; step <= LINER_STEPS; step++) {
    const around: number = LINER_FROM + ((LINER_TO - LINER_FROM) * step) / LINER_STEPS;
    const inner: number = LINER_OUTER_ANGLE - Math.max(0.004, linerThickness(around));
    positions.push(...onShell(inner, around), ...onShell(LINER_OUTER_ANGLE, around));
  }
  for (let step = 0; step < LINER_STEPS; step++) {
    const a: number = step * 2;
    // Wound to face out of the eye (away from its centre)
    indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** One lash: rooted in the liner, curling up and out past the eye's edge. */
function createLashGeometry(at: number, length: number): BufferGeometry {
  // Rooted on top of the liner, never sunk into the eye beneath it
  const root: Vec3 = onShell(LASH_ROOT_ANGLE, at, LINER_RADIUS + LASH_ROOT_RADIUS);
  // Out of the eye's plane radially, swept toward the outer corner and up
  const outward: Vec3 = [Math.cos(at), Math.sin(at), 0];
  const sweep: Vec3 = [0.55, 0.45, 0];
  const point = (share: number, lift: number): Vec3 => [
    root[0] + (outward[0] * 0.6 + sweep[0] * share) * length * share * 1.4,
    root[1] + (outward[1] * 0.6 + sweep[1] * share) * length * share * 1.4,
    root[2] + lift,
  ];
  return createTaperedTubeGeometry([root, point(0.5, 0.03), point(1, 0.04)], {
    radius: (t: number): number => LASH_ROOT_RADIUS + (LASH_TIP_RADIUS - LASH_ROOT_RADIUS) * t,
    flatten: 0.6,
    lengthSegments: 10,
    radialSegments: 6,
  });
}

/** The liner and its lashes as one geometry. */
export function createEyeLinerGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    createLinerBandGeometry(),
    ...LASHES.map((lash) => createLashGeometry(lash.at, lash.length)),
  ];
  const merged = mergeGeometries(parts, false);
  for (const part of parts) {
    part.dispose();
  }
  if (!merged) {
    throw new Error("Failed to merge the eye liner!");
  }
  return merged;
}
