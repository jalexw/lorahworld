import { type BufferGeometry, Matrix4, SphereGeometry, Vector3 } from "three";
import { degrees } from "./head-space";
import { mergeHairParts } from "./merge";
import { createShapedHairTailGeometry, sampleHairCurve } from "./tail";

/**
 * How far each plait slants from the braid's line: its lower end crosses in
 * toward the middle, so the plaits read as the braid's chevrons.
 */
const PLAIT_TILT: number = degrees(38);
/** How far off the braid's line each plait sits, as a share of the braid's width. */
const PLAIT_OFFSET: number = 0.2;
/** Samples taken to measure a braid's length. */
const LENGTH_SAMPLES: number = 64;

/**
 * A rounded lobe of hair: an ellipsoid at `center` whose long axis runs
 * along `along` and whose face looks along `facing`, with semi-axes `radii`
 * (across, along, out). The plaits of a braid, the tuft at its end.
 */
export function createHairLobeGeometry(
  center: Vector3,
  along: Vector3,
  facing: Vector3,
  radii: readonly [across: number, along: number, out: number],
): BufferGeometry {
  const y: Vector3 = along.clone().normalize();
  const z: Vector3 = facing.clone().addScaledVector(y, -facing.dot(y)).normalize();
  const x: Vector3 = new Vector3().crossVectors(y, z);
  return new SphereGeometry(1, 8, 6)
    .scale(radii[0], radii[1], radii[2])
    .applyMatrix4(new Matrix4().makeBasis(x, y, z))
    .translate(center.x, center.y, center.z);
}

export interface HairBraidOptions {
  /** The braid's path, root first: a Catmull-Rom spline through these points. */
  readonly points: readonly Vector3[];
  /** How many plaits cross over along it. */
  readonly plaits: number;
  /** The braid's width at `t` (0 at the root, 1 at the end). */
  readonly width: (t: number) => number;
}

/** Where one plait of a braid lies. */
export interface BraidPlait {
  readonly center: Vector3;
  /** Its long axis, slanting in toward the braid's middle down the braid. */
  readonly along: Vector3;
  /** Which way its face looks: away from the head's centre. */
  readonly facing: Vector3;
  /** Which side of the braid's line it sits on (+1 or −1), alternating. */
  readonly side: 1 | -1;
  readonly radii: readonly [across: number, along: number, out: number];
}

/**
 * Lay out a braid's plaits: evenly down its path, alternately to either
 * side of its line, each slanting in toward the middle and long enough to
 * overlap the next, facing away from the head's centre — on the scalp that
 * is straight out, hanging down the back it is backward.
 */
export function layoutBraidPlaits({ points, plaits, width }: HairBraidOptions): BraidPlait[] {
  const curve = sampleHairCurve(points);
  let length: number = 0;
  for (let index = 1; index <= LENGTH_SAMPLES; index++) {
    length += curve(index / LENGTH_SAMPLES).distanceTo(curve((index - 1) / LENGTH_SAMPLES));
  }
  const spacing: number = length / plaits;
  const layout: BraidPlait[] = [];
  for (let index = 0; index < plaits; index++) {
    const t: number = (index + 0.5) / plaits;
    const point: Vector3 = curve(t);
    const tangent: Vector3 = curve(Math.min(1, t + 0.01))
      .sub(curve(Math.max(0, t - 0.01)))
      .normalize();
    const facing: Vector3 = point.clone().addScaledVector(tangent, -point.dot(tangent)).normalize();
    const across: Vector3 = new Vector3().crossVectors(tangent, facing);
    const side: 1 | -1 = index % 2 === 0 ? 1 : -1;
    const w: number = width(t);
    layout.push({
      center: point.clone().addScaledVector(across, side * w * PLAIT_OFFSET),
      along: tangent
        .clone()
        .multiplyScalar(Math.cos(PLAIT_TILT))
        .addScaledVector(across, -side * Math.sin(PLAIT_TILT)),
      facing,
      side,
      radii: [w * 0.27, Math.max(w * 0.48, spacing * 0.75), w * 0.3],
    });
  }
  return layout;
}

/**
 * A three-strand braid down `points`: its plaits (see
 * {@link layoutBraidPlaits}) over a thin core of beads, so no light shows
 * between them.
 */
export function createHairBraidGeometry(options: HairBraidOptions): BufferGeometry {
  const parts: BufferGeometry[] = layoutBraidPlaits(options).map(
    (plait: BraidPlait): BufferGeometry =>
      createHairLobeGeometry(plait.center, plait.along, plait.facing, plait.radii),
  );
  parts.push(
    createShapedHairTailGeometry(
      options.points,
      (t: number): number => options.width(t) * 0.3,
      Math.max(2, Math.ceil(options.plaits / 2)),
    ),
  );
  return mergeHairParts(parts);
}
