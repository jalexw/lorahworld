import { type BufferGeometry, TorusGeometry, Vector3 } from "three";
import {
  createHairLockCapGeometry,
  createHairLockGeometry,
  createHairTailBundleGeometry,
  degrees,
  hairWhorl,
  headDirection,
  mergeHairParts,
  mirrorX,
  shadeHairPart,
  TIE_SHADE,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { FLAT_RADIUS, GATHERED_HAIRLINE } from "./shared";

/** How far back from the top of the head the tail is tied: high on the crown. */
const TIE_THETA: number = degrees(24);

/** The ponytail's base, at its tie. */
const BASE: Vector3 = headDirection(TIE_THETA, Math.PI).multiplyScalar(0.77);

/** The tail springs up and back off the crown before falling down the back. */
const TAIL: readonly Vector3[] = [
  BASE,
  new Vector3(0, 0.9, -0.5),
  new Vector3(0, 0.78, -0.86),
  new Vector3(0, 0.42, -1.0),
  new Vector3(0, 0.0, -0.98),
  new Vector3(0, -0.42, -0.9),
  new Vector3(0, -0.78, -0.8),
];

/** Gathered at the tie, puffing out just past it, tapering to the ends. */
function tailRadius(t: number): number {
  const puffAt: number = 0.22;
  if (t < puffAt) {
    const s: number = t / puffAt;
    return 0.17 + 0.06 * s * s * (3 - 2 * s);
  }
  return 0.23 - 0.16 * Math.pow((t - puffAt) / (1 - puffAt), 1.2);
}

/**
 * The right face-framing lock: slipping out from the hairline at the
 * temple, falling past the cheek well clear of the eye and curling in
 * toward the jaw.
 */
const RIGHT_FRAMING_LOCK: readonly Vector3[] = [
  headDirection(degrees(58), degrees(50)).multiplyScalar(0.755),
  new Vector3(0.62, 0.2, 0.42),
  new Vector3(0.7, -0.05, 0.36),
  new Vector3(0.68, -0.3, 0.34),
  new Vector3(0.58, -0.5, 0.36),
];

/** A soft lock, fuller below its root, thinning to a wisp. */
function lockRadius(t: number): number {
  return 0.06 + 0.025 * Math.sin(Math.PI * Math.min(1, t * 1.6)) - 0.045 * t;
}

export const highPonytail: HairStyleDefinition = {
  id: "high_ponytail",
  label: "High ponytail",
  description: "A high ponytail on the crown, with loose strands framing the face.",
  getGeometry: memoizeGeometry(() => {
    const tie: BufferGeometry = new TorusGeometry(0.16, 0.05, 6, 14)
      .rotateX(Math.PI / 2)
      .rotateX(-TIE_THETA)
      .translate(BASE.x, BASE.y, BASE.z);
    return mergeHairParts([
      // Drawn up from the hairline into the tie on the crown
      createHairLockCapGeometry({
        radius: FLAT_RADIUS,
        hairline: GATHERED_HAIRLINE,
        parting: hairWhorl(TIE_THETA, Math.PI),
        drawnBack: true,
        locks: 30,
        seed: 12,
      }),
      shadeHairPart(tie, TIE_SHADE),
      createHairTailBundleGeometry(TAIL, tailRadius, { strands: 8, seed: 12, segments: 36 }),
      createHairLockGeometry(RIGHT_FRAMING_LOCK, lockRadius, 24, 10),
      createHairLockGeometry(RIGHT_FRAMING_LOCK.map(mirrorX), lockRadius, 24, 10),
    ]);
  }),
};

export default highPonytail;
