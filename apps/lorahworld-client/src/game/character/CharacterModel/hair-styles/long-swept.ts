import {
  createAsymmetricHairline,
  createHairLockCapGeometry,
  type Hairline,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { LONG_CURTAIN } from "./long";
import { SIDE_SWEPT_PARTING, SWEPT_RADIUS } from "./swept";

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
 * side, over the long cut's locks falling past the shoulders.
 */
export const longSweptHair: HairStyleDefinition = {
  id: "long_swept",
  label: "Long side swept",
  description: "Long, straight hair with a fringe swept across to one side.",
  coversEars: true,
  getGeometry: memoizeGeometry(() =>
    createHairLockCapGeometry({
      radius: SWEPT_RADIUS,
      hairline: LONG_SWEPT_HAIRLINE,
      parting: SIDE_SWEPT_PARTING,
      curtain: LONG_CURTAIN,
      locks: 30,
      thickness: 0.05,
      overlap: 1.7,
      seed: 7,
    }),
  ),
};

export default longSweptHair;
