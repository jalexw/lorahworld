import type { BufferGeometry, Vector3 } from "three";
import {
  constantRadius,
  createHairShellGeometry,
  createHairSpikeGeometry,
  degrees,
  headDirection,
  mergeHairParts,
  type ShellRadius,
  UP,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";

/** The strip runs from the forehead over the crown to the nape. */
const MOHAWK_FRONT_THETA: number = degrees(56);
const MOHAWK_BACK_THETA: number = degrees(112);
/** Half-width of the strip of stubble under the spikes, in azimuth. */
const MOHAWK_STRIP_HALF_WIDTH: number = degrees(13);
const MOHAWK_SPIKE_COUNT: number = 11;

export const mohawk: HairStyleDefinition = {
  id: "mohawk",
  label: "Mohawk",
  description: "Shaved sides with a crest of spikes down the middle.",
  getGeometry: memoizeGeometry(() => {
    const stripRadius: ShellRadius = constantRadius(0.73);
    const parts: BufferGeometry[] = [
      // The strip is two narrow shells meeting at the crown: one down the
      // front of the head to the forehead, one down the back to the nape.
      createHairShellGeometry({
        radius: stripRadius,
        hairline: (): number => MOHAWK_FRONT_THETA,
        arc: { from: -MOHAWK_STRIP_HALF_WIDTH, to: MOHAWK_STRIP_HALF_WIDTH },
        columns: 4,
      }),
      createHairShellGeometry({
        radius: stripRadius,
        hairline: (): number => MOHAWK_BACK_THETA,
        arc: {
          from: Math.PI - MOHAWK_STRIP_HALF_WIDTH,
          to: Math.PI + MOHAWK_STRIP_HALF_WIDTH,
        },
        columns: 4,
      }),
    ];

    // Walk the centre line from the forehead (a negative angle tilts toward
    // the face) over the top to the nape.
    for (let index = 0; index < MOHAWK_SPIKE_COUNT; index++) {
      const t: number = index / (MOHAWK_SPIKE_COUNT - 1);
      const tilt: number =
        -MOHAWK_FRONT_THETA + t * (MOHAWK_FRONT_THETA + MOHAWK_BACK_THETA);
      const normal: Vector3 =
        tilt >= 0 ? headDirection(tilt, Math.PI) : headDirection(-tilt, 0);
      // Longest over the crown, shorter toward both ends.
      const length: number = 0.38 + 0.32 * Math.sin(Math.PI * t);
      const direction: Vector3 = normal
        .clone()
        .addScaledVector(UP, 0.7)
        .normalize();
      const root: Vector3 = normal.clone().multiplyScalar(0.6);
      parts.push(createHairSpikeGeometry(root, direction, length, 0.16));
    }

    return mergeHairParts(parts);
  }),
};

export default mohawk;
