import { TorusGeometry, type Vector3 } from "three";
import {
  createHairClumpGeometry,
  createHairShellGeometry,
  degrees,
  headDirection,
  mergeHairParts,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { FLAT_RADIUS, GATHERED_HAIRLINE } from "./shared";

export const bun: HairStyleDefinition = {
  id: "bun",
  label: "Bun",
  description: "Hair swept back into a bun on the crown.",
  getGeometry: memoizeGeometry(() => {
    const center: Vector3 = headDirection(degrees(36), Math.PI).multiplyScalar(0.86);
    return mergeHairParts([
      createHairShellGeometry({ radius: FLAT_RADIUS, hairline: GATHERED_HAIRLINE }),
      createHairClumpGeometry(center, 0.3, 12),
      // A wrap of hair around the base of the bun.
      new TorusGeometry(0.26, 0.06, 6, 16)
        .rotateX(Math.PI / 2 - degrees(36))
        .translate(center.x, center.y, center.z),
    ]);
  }),
};

export default bun;
