import { type BufferGeometry, TorusGeometry, Vector3 } from "three";
import {
  createHairLockCapGeometry,
  createHairTailBundleGeometry,
  degrees,
  hairWhorl,
  headDirection,
  mergeHairParts,
  shadeHairPart,
  TIE_SHADE,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { FLAT_RADIUS, GATHERED_HAIRLINE } from "./shared";

/** A tail gathered high at the back of the head, with a tie at its base. */
export const ponytail: HairStyleDefinition = {
  id: "ponytail",
  label: "Ponytail",
  description: "Hair pulled back into a high ponytail.",
  getGeometry: memoizeGeometry(() => {
    const base: Vector3 = headDirection(degrees(50), Math.PI).multiplyScalar(0.76);
    const tie: BufferGeometry = new TorusGeometry(0.15, 0.05, 6, 12)
      .rotateX(Math.PI / 2)
      .rotateX(degrees(-40))
      .translate(base.x, base.y, base.z);

    return mergeHairParts([
      // Drawn back from the hairline into the tie
      createHairLockCapGeometry({
        radius: FLAT_RADIUS,
        hairline: GATHERED_HAIRLINE,
        parting: hairWhorl(degrees(50), Math.PI),
        drawnBack: true,
        locks: 30,
        seed: 11,
      }),
      shadeHairPart(tie, TIE_SHADE),
      createHairTailBundleGeometry(
        [
          base,
          new Vector3(0, 0.36, -0.86),
          new Vector3(0, -0.05, -0.92),
          new Vector3(0, -0.5, -0.82),
          new Vector3(0, -0.92, -0.7),
        ],
        (t: number): number => 0.2 - 0.11 * t,
        { strands: 7, seed: 11 },
      ),
    ]);
  }),
};

export default ponytail;
