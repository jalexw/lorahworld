import {
  angleFromFace,
  createHairShellGeometry,
  createSymmetricHairline,
  fadedRadius,
  type Hairline,
  type ShellRadius,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { FADE_START, STUBBLE_RADIUS } from "./shared";

/** Combed straight back: a slightly higher forehead, sideburns kept. */
const SLICKED_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 57],
  [25, 58],
  [45, 72],
  [60, 92],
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
    createHairShellGeometry({
      radius: fadedRadius(SLICKED_TOP, STUBBLE_RADIUS, FADE_START, SLICKED_HAIRLINE),
      hairline: SLICKED_HAIRLINE,
    }),
  ),
};

export default slickedHair;
