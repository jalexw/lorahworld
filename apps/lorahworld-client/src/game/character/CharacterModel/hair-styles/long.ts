import {
  angleFromFace,
  CENTRE_PARTING,
  createHairLockCapGeometry,
  degrees,
  NATURAL_HAIRLINE,
} from "../hair-geometry";
import type { HairLockCurtain } from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS } from "./shared";

export const LONG_SKIRT_FROM_FACE: number = degrees(54);

/** Longest down the back, a little shorter where it frames the face. */
export function longHairBottomY(phi: number): number {
  const back: number = angleFromFace(phi) / Math.PI;
  return -1.15 - 0.2 * back;
}

/** The long cut's lengths as locks: past the shoulders, ends turned in a touch. */
export const LONG_CURTAIN: HairLockCurtain = {
  fromFace: LONG_SKIRT_FROM_FACE,
  bottomY: longHairBottomY,
  bottomRadius: (): number => 0.62,
  bulge: 0.06,
  curl: 0.03,
};

export const longHair: HairStyleDefinition = {
  id: "long",
  label: "Long",
  description: "Long, straight hair falling past the shoulders.",
  coversEars: true,
  getGeometry: memoizeGeometry(() =>
    createHairLockCapGeometry({
      radius: CAP_RADIUS,
      hairline: NATURAL_HAIRLINE,
      parting: CENTRE_PARTING,
      curtain: LONG_CURTAIN,
      locks: 30,
      thickness: 0.05,
      overlap: 1.7,
      seed: 9,
    }),
  ),
};

export default longHair;
