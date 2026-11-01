import {
  angleFromFace,
  createSymmetricHairline,
  type Hairline,
  type ShellRadius,
} from "../hair-geometry";
import { createFadedCutGeometry } from "./faded-cut";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { COMBED_BACK } from "./shared";

/** Combed straight back: a slightly higher forehead, sideburns kept. */
const SLICKED_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 57],
  [25, 57],
  [45, 66],
  [60, 88],
  [68, 104],
  [76, 112],
  [86, 112],
  [94, 102],
  [110, 100],
  [130, 108],
  [180, 116],
]);

/**
 * Flat over the forehead and building up toward the crown and the back,
 * the way hair combed straight back gathers behind the head.
 */
const SLICKED_TOP: ShellRadius = (theta: number, phi: number): number => {
  const toBack: number = angleFromFace(phi) / Math.PI;
  const onTop: number = Math.max(0, Math.cos(theta));
  return 0.745 + 0.07 * toBack * onTop;
};

export const slickedHair: HairStyleDefinition = {
  id: "slicked",
  label: "Slicked back",
  description: "Combed straight back and close to the head, with sideburns.",
  getGeometry: memoizeGeometry(() =>
    // Combed straight back: the locks run from the hairline back over the crown
    createFadedCutGeometry({
      top: SLICKED_TOP,
      hairline: SLICKED_HAIRLINE,
      parting: COMBED_BACK,
      drawnBack: true,
      seed: 4,
    }),
  ),
};

export default slickedHair;
