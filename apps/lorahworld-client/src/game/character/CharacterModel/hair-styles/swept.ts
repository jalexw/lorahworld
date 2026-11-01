import {
  createAsymmetricHairline,
  createHairLockCapGeometry,
  degrees,
  type HairParting,
  type Hairline,
  interpolateKeyframes,
  type ShellRadius,
  signedAngleFromFace,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS } from "./shared";

/**
 * A fringe swept from the character's left across the forehead and up to the
 * right: the hairline drops low over the left brow and climbs to a high
 * temple on the right, with the cap thickened where the fringe piles up.
 */
const SWEPT_HAIRLINE: Hairline = createAsymmetricHairline([
  [-180, 116],
  [-130, 108],
  [-90, 98],
  [-60, 90],
  [-45, 74],
  [-25, 66],
  [-5, 64],
  [10, 58],
  [25, 52],
  [40, 62],
  [55, 84],
  [70, 94],
  [90, 98],
  [130, 108],
  [180, 116],
]);

export const SWEPT_RADIUS: ShellRadius = (theta: number, phi: number): number => {
  const fromFace: number = (signedAngleFromFace(phi) * 180) / Math.PI;
  const thetaDegrees: number = (theta * 180) / Math.PI;
  // The fringe is fullest over the left brow and fades out around the sides
  // and up toward the crown.
  const across: number = interpolateKeyframes(fromFace, [
    [-70, 0],
    [-30, 1],
    [0, 0.8],
    [35, 0],
  ]);
  const down: number = interpolateKeyframes(thetaDegrees, [
    [20, 0],
    [55, 1],
    [70, 1],
  ]);
  return CAP_RADIUS(theta, phi) + 0.05 * across * down;
};

/**
 * Parted high on the right and running back to the crown, the fringe
 * swept from it across the forehead to the left.
 */
export const SIDE_SWEPT_PARTING: HairParting = {
  front: [degrees(34), degrees(34)],
  back: [degrees(18), Math.PI],
  sweepLeft: 1.3,
};

export const sweptHair: HairStyleDefinition = {
  id: "swept",
  label: "Side swept",
  description: "Short hair with a fringe swept across to one side.",
  getGeometry: memoizeGeometry(() =>
    createHairLockCapGeometry({
      radius: SWEPT_RADIUS,
      hairline: SWEPT_HAIRLINE,
      parting: SIDE_SWEPT_PARTING,
      locks: 30,
      seed: 8,
    }),
  ),
};

export default sweptHair;
