import {
  CENTRE_PARTING,
  constantRadius,
  createHairLockCapGeometry,
  createHairShellGeometry,
  createSymmetricHairline,
  domedRadius,
  type Hairline,
  mergeHairParts,
  shadeHairPart,
} from "../hair-geometry";
import { CLIPPED_SHADE } from "./faded-cut";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { SIDEBURN_HAIRLINE, STUBBLE_RADIUS } from "./shared";

/** The long top stops high above the ears, disconnected from the stubble. */
const UNDERCUT_TOP_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 52],
  [30, 54],
  [50, 64],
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
      shadeHairPart(
        createHairShellGeometry({
          radius: constantRadius(STUBBLE_RADIUS),
          hairline: SIDEBURN_HAIRLINE,
        }),
        CLIPPED_SHADE,
      ),
      // The long top, parted in the middle and falling to either side
      createHairLockCapGeometry({
        radius: domedRadius(0.8, 0.05),
        hairline: UNDERCUT_TOP_HAIRLINE,
        parting: CENTRE_PARTING,
        locks: 28,
        thickness: 0.06,
        seed: 6,
      }),
    ]),
  ),
};

export default undercutHair;
