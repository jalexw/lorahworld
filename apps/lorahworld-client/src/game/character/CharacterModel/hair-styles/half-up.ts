import { type BufferGeometry, TorusGeometry, Vector3 } from "three";
import {
  angleFromFace,
  CENTRE_PARTING,
  createHairLockCapGeometry,
  createHairTailBundleGeometry,
  createSymmetricHairline,
  degrees,
  HAIR_CAP_RADIUS,
  type Hairline,
  headDirection,
  interpolateKeyframes,
  mergeHairParts,
  type ShellRadius,
  shadeHairPart,
  TIE_SHADE,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { LONG_CURTAIN } from "./long";
import { CAP_RADIUS } from "./shared";

/**
 * Curtain bangs: parted high in the middle so the forehead shows, sweeping
 * down and out to either side — above the brows until they are clear of
 * the eyes (the soft, wide locks spill a little below their hairline, so
 * it stays high over the outer brows), then falling to the cheekbones,
 * where the long hair takes over.
 */
const CURTAIN_BANGS_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 53],
  [10, 56],
  [22, 64],
  [34, 65],
  [44, 77],
  [54, 100],
  [100, 100],
  [130, 108],
  [180, 116],
]);

/**
 * The cap, swelling where the bangs sweep out to the sides of the forehead
 * and dipping along the centre part over the front of the head.
 */
const CURTAIN_BANGS_RADIUS: ShellRadius = (theta: number, phi: number): number => {
  const fromFace: number = (angleFromFace(phi) * 180) / Math.PI;
  const thetaDegrees: number = (theta * 180) / Math.PI;
  const across: number = interpolateKeyframes(fromFace, [
    [0, 0.2],
    [15, 0.8],
    [30, 1],
    [45, 0.9],
    [60, 0.2],
    [80, 0],
  ]);
  const down: number = interpolateKeyframes(thetaDegrees, [
    [30, 0],
    [60, 1],
  ]);
  const x: number = Math.sin(theta) * Math.sin(phi) * HAIR_CAP_RADIUS;
  const front: number = Math.min(1, Math.max(0, Math.cos(phi) * 3));
  const part: number = 0.012 * front * Math.exp(-((x / 0.035) ** 2));
  return CAP_RADIUS(theta, phi) + 0.05 * across * down - part;
};

/** Where the top half is gathered: a little tail at the back of the crown. */
const TIE_THETA: number = degrees(50);
const BASE: Vector3 = headDirection(TIE_THETA, Math.PI).multiplyScalar(0.79);
const HALF_UP_TAIL: readonly Vector3[] = [
  BASE,
  new Vector3(0, 0.46, -0.86),
  new Vector3(0, 0.24, -0.97),
  new Vector3(0, -0.06, -0.96),
  new Vector3(0, -0.36, -0.89),
];

/** Gathered at the tie, full just below it, thinning to its ends. */
function halfUpTailRadius(t: number): number {
  return 0.13 + 0.045 * Math.sin(Math.PI * Math.min(1, t * 2)) - 0.08 * t;
}

/**
 * Long hair with its top half drawn back into a little tail at the crown,
 * the rest left down past the shoulders, under curtain bangs.
 */
export const halfUpHair: HairStyleDefinition = {
  id: "half_up",
  label: "Half-up",
  description: "Long hair half up in a little tail, with curtain bangs parted in the middle.",
  coversEars: true,
  getGeometry: memoizeGeometry(() => {
    const tie: BufferGeometry = new TorusGeometry(0.12, 0.045, 6, 12)
      .rotateX(Math.PI / 2)
      .rotateX(-TIE_THETA)
      .translate(BASE.x, BASE.y, BASE.z);
    return mergeHairParts([
      createHairLockCapGeometry({
        radius: CURTAIN_BANGS_RADIUS,
        hairline: CURTAIN_BANGS_HAIRLINE,
        parting: CENTRE_PARTING,
        curtain: LONG_CURTAIN,
        locks: 30,
        thickness: 0.05,
        overlap: 1.7,
        seed: 15,
      }),
      shadeHairPart(tie, TIE_SHADE),
      createHairTailBundleGeometry(HALF_UP_TAIL, halfUpTailRadius, { strands: 6, seed: 15, segments: 20 }),
    ]);
  }),
};

export default halfUpHair;
