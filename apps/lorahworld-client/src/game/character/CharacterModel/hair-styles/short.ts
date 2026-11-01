import { createHairLockCapGeometry, NATURAL_HAIRLINE } from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS } from "./shared";

export const shortHair: HairStyleDefinition = {
  id: "short",
  label: "Short",
  description: "A neat, short cut with a natural hairline.",
  getGeometry: memoizeGeometry(() =>
    createHairLockCapGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE, locks: 30, seed: 1 }),
  ),
};

export default shortHair;
