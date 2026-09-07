import { type BufferGeometry, TorusGeometry, Vector3 } from "three";
import {
  createHairShellGeometry,
  createHairTailGeometry,
  degrees,
  headDirection,
  mergeHairParts,
  mirrorX,
  NATURAL_HAIRLINE,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS } from "./shared";

/** Where each pigtail is gathered: low on the side, a little behind the ear. */
const PIGTAIL_BASE: Vector3 = headDirection(degrees(72), degrees(112)).multiplyScalar(0.74);

export const pigtails: HairStyleDefinition = {
  id: "pigtails",
  label: "Pigtails",
  description: "Two tails tied low on either side.",
  getGeometry: memoizeGeometry(() => {
    const rightTailPoints: readonly Vector3[] = [
      PIGTAIL_BASE,
      new Vector3(0.9, 0.05, -0.34),
      new Vector3(0.92, -0.35, -0.34),
      new Vector3(0.84, -0.78, -0.3),
      new Vector3(0.76, -1.08, -0.26),
    ];
    const tie = (center: Vector3): BufferGeometry =>
      new TorusGeometry(0.13, 0.045, 6, 12)
        .rotateY(Math.PI / 2)
        .rotateZ(degrees(20))
        .translate(center.x, center.y, center.z);

    return mergeHairParts([
      createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
      tie(PIGTAIL_BASE),
      tie(mirrorX(PIGTAIL_BASE)),
      createHairTailGeometry(rightTailPoints, 0.18, 0.08, 10),
      createHairTailGeometry(rightTailPoints.map(mirrorX), 0.18, 0.08, 10),
    ]);
  }),
};

export default pigtails;
