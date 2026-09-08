import {
  createHairShellGeometry,
  degrees,
  fadedRadius,
  interpolateKeyframes,
  type ShellRadius,
  signedAngleFromFace,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS, FADE_START, SIDEBURN_HAIRLINE, STUBBLE_RADIUS } from "./shared";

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

export const comboverHair: HairStyleDefinition = {
  id: "combover",
  label: "Comb over",
  description: "Parted on one side and combed across, with faded sides.",
  getGeometry: memoizeGeometry(() =>
    createHairShellGeometry({
      radius: fadedRadius(
        COMBOVER_TOP,
        STUBBLE_RADIUS,
        FADE_START,
        SIDEBURN_HAIRLINE,
        degrees(45),
      ),
      hairline: SIDEBURN_HAIRLINE,
    }),
  ),
};

export default comboverHair;
