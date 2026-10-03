import {
  createAsymmetricHairline,
  createHairShellGeometry,
  createHairSkirtGeometry,
  HAIR_CAP_RADIUS,
  type Hairline,
  mergeHairParts,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { LONG_SKIRT_FROM_FACE, longHairBottomY } from "./long";
import { SWEPT_RADIUS } from "./swept";

/**
 * The side-swept cut's hairline (see `swept.ts`) with the fringe a little
 * higher across the forehead, so it sweeps over the top of the brows
 * rather than hiding them: lowest over the left brow, climbing to a high
 * temple on the right.
 */
const LONG_SWEPT_HAIRLINE: Hairline = createAsymmetricHairline([
  [-180, 116],
  [-130, 108],
  [-90, 98],
  [-60, 88],
  [-45, 70],
  [-25, 60],
  [-5, 57],
  [10, 52],
  [25, 47],
  [40, 57],
  [55, 80],
  [70, 94],
  [90, 98],
  [130, 108],
  [180, 116],
]);

/**
 * Long, straight hair parted to one side: a fringe swept across the
 * forehead from a low corner over one brow to a high temple on the other
 * side, over the long cut's hair falling past the shoulders.
 */
export const longSweptHair: HairStyleDefinition = {
  id: "long_swept",
  label: "Long side swept",
  description: "Long, straight hair with a fringe swept across to one side.",
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({ radius: SWEPT_RADIUS, hairline: LONG_SWEPT_HAIRLINE }),
      createHairSkirtGeometry({
        fromFace: LONG_SKIRT_FROM_FACE,
        topTheta: LONG_SWEPT_HAIRLINE,
        topRadius: HAIR_CAP_RADIUS,
        bottomY: longHairBottomY,
        bottomRadius: (): number => 0.62,
        bulge: 0.06,
        rows: 10,
      }),
    ]),
  ),
};

export default longSweptHair;
