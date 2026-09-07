import {
  angleFromFace,
  createHairShellGeometry,
  createHairSkirtGeometry,
  createSymmetricHairline,
  degrees,
  domedRadius,
  type Hairline,
  mergeHairParts,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";

/**
 * A bob has straight bangs across the forehead; the hairline drops around
 * the temples to where the skirt takes over at the sides.
 */
const BOB_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 62],
  [22, 62],
  [36, 66],
  [50, 84],
  [70, 96],
  [100, 100],
  [180, 102],
]);
const BOB_SKIRT_FROM_FACE: number = degrees(50);
const BOB_RADIUS: number = 0.77;

export const bobHair: HairStyleDefinition = {
  id: "bob",
  label: "Bob",
  description: "Chin-length hair with straight bangs.",
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({
        radius: domedRadius(BOB_RADIUS, 0.04),
        hairline: BOB_HAIRLINE,
      }),
      createHairSkirtGeometry({
        fromFace: BOB_SKIRT_FROM_FACE,
        topTheta: BOB_HAIRLINE,
        topRadius: BOB_RADIUS,
        bottomY: (phi: number): number =>
          // A touch longer at the front so the ends frame the chin.
          -0.62 - 0.1 * (1 - angleFromFace(phi) / Math.PI),
        bottomRadius: (): number => 0.68,
        bulge: 0.02,
      }),
    ]),
  ),
};

export default bobHair;
