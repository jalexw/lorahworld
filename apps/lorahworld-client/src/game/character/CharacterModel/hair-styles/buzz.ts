import {
  createHairShellGeometry,
  createSymmetricHairline,
  type Hairline,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { FLAT_RADIUS } from "./shared";

/** A buzz cut's hairline sits a touch higher all round than a grown-out cut. */
const BUZZ_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 56],
  [25, 58],
  [45, 72],
  [60, 92],
  [90, 98],
  [130, 106],
  [180, 112],
]);

export const buzzHair: HairStyleDefinition = {
  id: "buzz",
  label: "Buzz cut",
  description: "Hair cropped close to the scalp.",
  getGeometry: memoizeGeometry(() =>
    createHairShellGeometry({ radius: FLAT_RADIUS, hairline: BUZZ_HAIRLINE }),
  ),
};

export default buzzHair;
