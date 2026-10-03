import { type BufferGeometry, Quaternion, TorusGeometry, Vector3 } from "three";
import {
  createHairBraidGeometry,
  createHairLobeGeometry,
  createHairShellGeometry,
  degrees,
  mergeHairParts,
  mirrorX,
  sampleHairCurve,
  type ShellRadius,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { GATHERED_HAIRLINE } from "./shared";

/** The flat cap the braids are woven from (see `FLAT_RADIUS`), parted down the middle. */
const FLAT: number = 0.735;
const PART_DEPTH: number = 0.014;
const PART_HALF_WIDTH: number = 0.035;

const PARTED_FLAT_RADIUS: ShellRadius = (theta: number, phi: number): number => {
  const x: number = FLAT * Math.sin(theta) * Math.sin(phi);
  return FLAT - PART_DEPTH * Math.exp(-((x / PART_HALF_WIDTH) ** 2));
};

/** How far out from the head's centre a braid's line runs over the scalp. */
const SCALP_LINE_RADIUS: number = 0.75;

/**
 * A point on the scalp `x` to one side of the centre line, `beta` round the
 * head from straight up (positive toward the face, negative toward the back).
 */
function scalpPoint(x: number, beta: number): Vector3 {
  const r: number = Math.sqrt(SCALP_LINE_RADIUS ** 2 - x * x);
  return new Vector3(x, r * Math.cos(beta), r * Math.sin(beta));
}

/**
 * The right braid's path: from the front hairline beside the part, back
 * over the crown (drawing in toward the middle as it gathers hair) to the
 * nape, then hanging down the back.
 */
const RIGHT_BRAID: readonly Vector3[] = [
  scalpPoint(0.21, degrees(44)),
  scalpPoint(0.23, degrees(20)),
  scalpPoint(0.23, degrees(-5)),
  scalpPoint(0.22, degrees(-30)),
  scalpPoint(0.21, degrees(-55)),
  scalpPoint(0.2, degrees(-80)),
  scalpPoint(0.19, degrees(-104)),
  scalpPoint(0.18, degrees(-126)),
  new Vector3(0.18, -0.62, -0.76),
  new Vector3(0.18, -0.84, -0.77),
  new Vector3(0.17, -1.05, -0.74),
];

/** Where the braid leaves the scalp, as a share of its path. */
const NAPE_T: number = 7 / (RIGHT_BRAID.length - 1);

/** Already chunky at the forehead, filling out as it gathers hair, tapering to its tie. */
function braidWidth(t: number): number {
  if (t < NAPE_T) {
    return 0.17 + 0.08 * (t / NAPE_T);
  }
  return 0.25 - 0.09 * ((t - NAPE_T) / (1 - NAPE_T));
}

/** A tie round the end of a braid and the little tuft of hair below it. */
function braidEnd(points: readonly Vector3[]): BufferGeometry[] {
  const curve = sampleHairCurve(points);
  const end: Vector3 = curve(1);
  const down: Vector3 = end.clone().sub(curve(0.97)).normalize();
  const backward: Vector3 = new Vector3(0, 0, -1);
  const tie: BufferGeometry = new TorusGeometry(0.075, 0.03, 6, 12)
    .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), down))
    .translate(end.x, end.y, end.z);
  const tuftCenter: Vector3 = end.clone().addScaledVector(down, 0.1);
  return [tie, createHairLobeGeometry(tuftCenter, down, backward, [0.085, 0.12, 0.075])];
}

export const frenchBraids: HairStyleDefinition = {
  id: "french_braids",
  label: "French braids",
  description: "Two French braids woven back from a centre part, hanging down the back.",
  getGeometry: memoizeGeometry(() => {
    const leftBraid: readonly Vector3[] = RIGHT_BRAID.map(mirrorX);
    const plaits: number = 26;
    return mergeHairParts([
      createHairShellGeometry({
        radius: PARTED_FLAT_RADIUS,
        hairline: GATHERED_HAIRLINE,
        columns: 72,
      }),
      createHairBraidGeometry({ points: RIGHT_BRAID, plaits, width: braidWidth }),
      createHairBraidGeometry({ points: leftBraid, plaits, width: braidWidth }),
      ...braidEnd(RIGHT_BRAID),
      ...braidEnd(leftBraid),
    ]);
  }),
};

export default frenchBraids;
