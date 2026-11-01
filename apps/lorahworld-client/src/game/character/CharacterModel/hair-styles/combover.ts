import {
  degrees,
  type HairParting,
  interpolateKeyframes,
  type ShellRadius,
  signedAngleFromFace,
} from "../hair-geometry";
import { createFadedCutGeometry } from "./faded-cut";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS, SIDEBURN_HAIRLINE } from "./shared";

/**
 * Hair on top combed from a part on the character's left across to the
 * right: a shallow groove along the part, and the hair beside it piled a
 * little higher on the side it is combed toward. Faded sides with sideburns.
 */
const COMBOVER_TOP: ShellRadius = (theta: number, phi: number): number => {
  const fromFace: number = (signedAngleFromFace(phi) * 180) / Math.PI;
  const thetaDegrees: number = (theta * 180) / Math.PI;
  // Across the head: nothing far left, a groove at the part, then the swept
  // mass to the right of it fading out down the right side.
  const across: number = interpolateKeyframes(fromFace, [
    [-80, 0],
    [-40, 0.25],
    [-28, -0.2],
    [-16, 0.9],
    [15, 1],
    [50, 0.6],
    [95, 0],
  ]);
  // Only the top of the head is combed over; the sides stay flat.
  const onTop: number = interpolateKeyframes(thetaDegrees, [
    [0, 1],
    [55, 1],
    [78, 0],
  ]);
  return CAP_RADIUS(theta, phi) + 0.06 * across * onTop;
};

/** Parted on the character's left and combed across to the right. */
const COMBOVER_PARTING: HairParting = {
  front: [degrees(32), degrees(-30)],
  back: [degrees(20), Math.PI],
  sweepRight: 1.3,
};

export const comboverHair: HairStyleDefinition = {
  id: "combover",
  label: "Comb over",
  description: "Parted on one side and combed across, with faded sides.",
  getGeometry: memoizeGeometry(() =>
    createFadedCutGeometry({
      top: COMBOVER_TOP,
      hairline: SIDEBURN_HAIRLINE,
      fadeFromFace: degrees(45),
      parting: COMBOVER_PARTING,
      seed: 3,
    }),
  ),
};

export default comboverHair;
