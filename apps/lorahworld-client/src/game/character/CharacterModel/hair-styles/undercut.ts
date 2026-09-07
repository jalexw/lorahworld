import {
  constantRadius,
  createHairShellGeometry,
  createSymmetricHairline,
  domedRadius,
  type Hairline,
  mergeHairParts,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { SIDEBURN_HAIRLINE, STUBBLE_RADIUS } from "./shared";

/** The long top stops high above the ears, disconnected from the stubble. */
const UNDERCUT_TOP_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 52],
  [30, 56],
  [50, 68],
  [70, 74],
  [180, 76],
]);

/** A thick, slightly domed top over clipped sides and back with sideburns. */
export const undercutHair: HairStyleDefinition = {
  id: "undercut",
  label: "Undercut",
  description: "Long on top with the sides and back clipped short.",
  getGeometry: memoizeGeometry(() =>
    mergeHairParts([
      createHairShellGeometry({
        radius: constantRadius(STUBBLE_RADIUS),
        hairline: SIDEBURN_HAIRLINE,
      }),
      createHairShellGeometry({
        radius: domedRadius(0.8, 0.05),
        hairline: UNDERCUT_TOP_HAIRLINE,
      }),
    ]),
  ),
};

export default undercutHair;
