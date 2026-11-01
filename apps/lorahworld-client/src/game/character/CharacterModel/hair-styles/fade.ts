import { createFadedCutGeometry } from "./faded-cut";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS, SIDEBURN_HAIRLINE } from "./shared";

/** Short on top, tapering to stubble around the sides and back, with sideburns. */
export const fadeHair: HairStyleDefinition = {
  id: "fade",
  label: "Fade",
  description: "Short on top, faded down to stubble at the sides and back.",
  getGeometry: memoizeGeometry(() =>
    createFadedCutGeometry({ top: CAP_RADIUS, hairline: SIDEBURN_HAIRLINE, seed: 2 }),
  ),
};

export default fadeHair;
