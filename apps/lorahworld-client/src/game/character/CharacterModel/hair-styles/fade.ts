import { createHairShellGeometry, fadedRadius } from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS, FADE_START, SIDEBURN_HAIRLINE, STUBBLE_RADIUS } from "./shared";

/** Short on top, tapering to stubble around the sides and back, with sideburns. */
export const fadeHair: HairStyleDefinition = {
  id: "fade",
  label: "Fade",
  description: "Short on top, faded down to stubble at the sides and back.",
  getGeometry: memoizeGeometry(() =>
    createHairShellGeometry({
      radius: fadedRadius(CAP_RADIUS, STUBBLE_RADIUS, FADE_START, SIDEBURN_HAIRLINE),
      hairline: SIDEBURN_HAIRLINE,
    }),
  ),
};

export default fadeHair;
