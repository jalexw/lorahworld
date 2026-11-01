import { angleFromFace, degrees, interpolateKeyframes, type ShellRadius } from "../hair-geometry";
import { createFadedCutGeometry } from "./faded-cut";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS, COMBED_BACK, COMBED_BACK_SIDEBURN_HAIRLINE } from "./shared";

/**
 * The front swept up and back into a raised wave over the forehead, tailing
 * off toward the crown; faded sides with sideburns.
 */
const QUIFF_TOP: ShellRadius = (theta: number, phi: number): number => {
  const fromFace: number = (angleFromFace(phi) * 180) / Math.PI;
  const thetaDegrees: number = (theta * 180) / Math.PI;
  const atFront: number = interpolateKeyframes(fromFace, [
    [0, 1],
    [35, 1],
    [70, 0],
  ]);
  // Tallest just behind the hairline, gone by the crown.
  const wave: number = interpolateKeyframes(thetaDegrees, [
    [10, 0],
    [35, 1],
    [50, 1],
    [62, 0],
  ]);
  return CAP_RADIUS(theta, phi) + 0.16 * atFront * wave;
};

export const quiffHair: HairStyleDefinition = {
  id: "quiff",
  label: "Quiff",
  description: "Swept up and back into a wave at the front, with faded sides.",
  getGeometry: memoizeGeometry(() =>
    // Swept up off the forehead and back over the crown
    createFadedCutGeometry({
      top: QUIFF_TOP,
      hairline: COMBED_BACK_SIDEBURN_HAIRLINE,
      fadeFromFace: degrees(45),
      parting: COMBED_BACK,
      drawnBack: true,
      seed: 5,
    }),
  ),
};

export default quiffHair;
