import type { BufferGeometry } from "three";
import { angleFromFace, degrees } from "./head-space";
import { type HairLockPath, LOCK_MIN_RADIUS } from "./lock-path";
import { shadeHairPart, smoothRamp, UNDERLAYER_SHADE } from "./shade";
import { createHairShellGeometry } from "./shell";
import { createHairSkirtGeometry } from "./skirt";

/** The shadowed hair the locks lie on, so no scalp shows between them. */
export function createLockUnderlayer(path: HairLockPath, hairlineInset: number): BufferGeometry[] {
  const { radius, hairline, thickness, curtain } = path;
  const inset: number = thickness * 0.85;
  const parts: BufferGeometry[] = [
    createHairShellGeometry({
      radius: (theta, phi) => Math.max(LOCK_MIN_RADIUS, radius(theta, phi) - inset),
      // Short of the locks' tips round the face, under the curtain's roots behind
      hairline: (phi) =>
        hairline(phi) -
        hairlineInset * (curtain ? 1 - smoothRamp(angleFromFace(phi), curtain.fromFace - degrees(12), curtain.fromFace) : 1),
    }),
  ];
  if (curtain) {
    parts.push(
      createHairSkirtGeometry({
        fromFace: curtain.fromFace + degrees(4),
        topTheta: hairline,
        topRadius: Math.max(LOCK_MIN_RADIUS, radius(hairline(Math.PI), Math.PI) - inset),
        bottomY: (phi) => curtain.bottomY(phi) + 0.14,
        bottomRadius: (phi) => curtain.bottomRadius(phi) - thickness * 0.6,
        bulge: curtain.bulge ?? 0,
        thickness: 0.04,
        rows: 10,
      }),
    );
  }
  return parts.map((part) => shadeHairPart(part, UNDERLAYER_SHADE));
}
