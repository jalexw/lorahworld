import {
  angleFromFace,
  createHairShellGeometry,
  createHairSkirtGeometry,
  degrees,
  HAIR_CAP_RADIUS,
  mergeHairParts,
  NATURAL_HAIRLINE,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS } from "./shared";

const LONG_SKIRT_FROM_FACE: number = degrees(54);

export const longHair: HairStyleDefinition = {
  id: "long",
  label: "Long",
  description: "Long, straight hair falling past the shoulders.",
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
      createHairSkirtGeometry({
        fromFace: LONG_SKIRT_FROM_FACE,
        topTheta: NATURAL_HAIRLINE,
        topRadius: HAIR_CAP_RADIUS,
        bottomY: (phi: number): number => {
          // Longest down the back, a little shorter where it frames the face.
          const back: number = angleFromFace(phi) / Math.PI;
          return -1.15 - 0.2 * back;
        },
        bottomRadius: (): number => 0.62,
        bulge: 0.06,
        rows: 10,
      }),
    ]),
  ),
};

export default longHair;
