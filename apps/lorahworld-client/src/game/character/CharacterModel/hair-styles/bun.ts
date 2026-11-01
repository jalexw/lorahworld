import { TorusGeometry, Vector3 } from "three";
import {
  createHairClumpGeometry,
  createHairLockCapGeometry,
  createHairLockGeometry,
  degrees,
  hairWhorl,
  headDirection,
  mergeHairParts,
  shadeHairPart,
  TIE_SHADE,
  UNDERLAYER_SHADE,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { FLAT_RADIUS, GATHERED_HAIRLINE } from "./shared";

/** Where the bun sits: on the crown, a little toward the back. */
const BUN_THETA: number = degrees(36);
const BUN_RADIUS: number = 0.3;
const COIL_TURNS: number = 2.3;

/**
 * The twisted length wound round and round the bun from its base up to its
 * top, like a coiled rope, over a shadowed core.
 */
function createBunCoilPoints(center: Vector3, axis: Vector3): Vector3[] {
  const side: Vector3 = new Vector3(1, 0, 0);
  const across: Vector3 = new Vector3().crossVectors(axis, side).normalize();
  const points: Vector3[] = [];
  const steps: number = 40;
  for (let step = 0; step <= steps; step++) {
    const s: number = step / steps;
    const angle: number = s * COIL_TURNS * Math.PI * 2;
    const height: number = -0.12 + 0.3 * s;
    const ring: number = Math.sqrt(Math.max(0.0025, (BUN_RADIUS - 0.06) ** 2 - height * height));
    points.push(
      center
        .clone()
        .addScaledVector(axis, height)
        .addScaledVector(side, ring * Math.cos(angle))
        .addScaledVector(across, ring * Math.sin(angle)),
    );
  }
  return points;
}

export const bun: HairStyleDefinition = {
  id: "bun",
  label: "Bun",
  description: "Hair swept back into a bun on the crown.",
  getGeometry: memoizeGeometry(() => {
    const axis: Vector3 = headDirection(BUN_THETA, Math.PI);
    const center: Vector3 = axis.clone().multiplyScalar(0.86);
    return mergeHairParts([
      // Drawn back from the hairline into the bun
      createHairLockCapGeometry({
        radius: FLAT_RADIUS,
        hairline: GATHERED_HAIRLINE,
        parting: hairWhorl(BUN_THETA, Math.PI),
        drawnBack: true,
        locks: 30,
        seed: 16,
      }),
      shadeHairPart(createHairClumpGeometry(center, BUN_RADIUS - 0.07, 12), UNDERLAYER_SHADE),
      createHairLockGeometry(
        createBunCoilPoints(center, axis),
        (t: number): number => 0.095 - 0.045 * t,
        96,
        10,
      ),
      // A tie round the base of the bun
      shadeHairPart(
        new TorusGeometry(0.22, 0.045, 6, 16)
          .rotateX(Math.PI / 2 - BUN_THETA)
          .translate(center.x, center.y, center.z)
          .translate(-axis.x * 0.1, -axis.y * 0.1, -axis.z * 0.1),
        TIE_SHADE,
      ),
    ]);
  }),
};

export default bun;
