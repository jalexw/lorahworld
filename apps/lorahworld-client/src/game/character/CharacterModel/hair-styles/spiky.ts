import type { BufferGeometry, Vector3 } from "three";
import {
  constantRadius,
  createHairShellGeometry,
  createHairSpikeGeometry,
  degrees,
  forEachRingDirection,
  type HairRing,
  mergeHairParts,
  NATURAL_HAIRLINE,
  UP,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";

/** Spikes are rooted inside the head so only the tapered tips show. */
const SPIKE_ROOT_RADIUS: number = 0.66;
/** Spikes lean toward straight up rather than following the head normal. */
const SPIKE_UPWARD_LEAN: number = 0.45;

interface SpikeRing extends HairRing {
  length: number;
  baseRadius: number;
}

const SPIKE_RINGS: readonly SpikeRing[] = [
  { theta: degrees(0), count: 1, length: 0.5, baseRadius: 0.18 },
  {
    theta: degrees(34),
    count: 6,
    phiOffset: degrees(30),
    length: 0.55,
    baseRadius: 0.19,
  },
  {
    theta: degrees(62),
    count: 8,
    phiOffset: degrees(22.5),
    frontalGap: degrees(35),
    length: 0.5,
    baseRadius: 0.17,
  },
  {
    theta: degrees(88),
    count: 8,
    phiOffset: degrees(22.5),
    frontalGap: degrees(60),
    length: 0.38,
    baseRadius: 0.14,
  },
];

export const spikyHair: HairStyleDefinition = {
  id: "spiky",
  label: "Spiky",
  description: "Short hair gelled up into messy spikes.",
  getGeometry: memoizeGeometry(() => {
    const parts: BufferGeometry[] = [
      createHairShellGeometry({
        radius: constantRadius(0.745),
        hairline: NATURAL_HAIRLINE,
      }),
    ];

    for (const ring of SPIKE_RINGS) {
      forEachRingDirection(ring, (normal, _phi, index) => {
        // Alternate the spike length so the ring reads as messy hair rather
        // than as an evenly pointed crown.
        const length: number = ring.length * (index % 2 === 0 ? 1 : 0.72);
        const direction: Vector3 = normal
          .clone()
          .addScaledVector(UP, SPIKE_UPWARD_LEAN)
          .normalize();
        const root: Vector3 = normal.clone().multiplyScalar(SPIKE_ROOT_RADIUS);
        parts.push(
          createHairSpikeGeometry(root, direction, length, ring.baseRadius),
        );
      });
    }

    return mergeHairParts(parts);
  }),
};

export default spikyHair;
