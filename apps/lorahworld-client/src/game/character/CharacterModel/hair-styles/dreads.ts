import type { BufferGeometry, Vector3 } from "three";
import {
  createHairShellGeometry,
  createHairStrandGeometry,
  degrees,
  forEachRingDirection,
  type HairRing,
  horizontalDirection,
  mergeHairParts,
  NATURAL_HAIRLINE,
  UP,
} from "../hair-geometry";
import { type HairStyleDefinition, memoizeGeometry } from "./HairStyleDefinition";
import { CAP_RADIUS } from "./shared";

/** Where the hanging locks are rooted. */
const DREADLOCK_ROOT_RADIUS: number = 0.72;

interface LockRing extends HairRing {
  length: number;
  /** How far the lock leans away from the head before it hangs down. */
  outwardLean: number;
  /** How much of the direction is straight down (negative up). */
  droop: number;
}

const DREADLOCK_RINGS: readonly LockRing[] = [
  {
    theta: degrees(28),
    count: 8,
    phiOffset: degrees(22.5),
    frontalGap: degrees(30),
    length: 0.62,
    outwardLean: 0.5,
    droop: 0.85,
  },
  {
    theta: degrees(58),
    count: 12,
    frontalGap: degrees(40),
    length: 0.75,
    outwardLean: 0.3,
    droop: 1,
  },
  {
    theta: degrees(86),
    count: 16,
    phiOffset: degrees(11),
    frontalGap: degrees(48),
    length: 0.85,
    outwardLean: 0.15,
    droop: 1,
  },
];

export const dreadlocks: HairStyleDefinition = {
  id: "dreads",
  label: "Dreadlocks",
  description: "Thick locks falling from the crown around the sides and back.",
  coversEars: true,
  getGeometry: memoizeGeometry(() => {
    const parts: BufferGeometry[] = [
      createHairShellGeometry({ radius: CAP_RADIUS, hairline: NATURAL_HAIRLINE }),
    ];

    for (const ring of DREADLOCK_RINGS) {
      forEachRingDirection(ring, (normal, phi, index) => {
        const length: number = ring.length * (index % 2 === 0 ? 1 : 0.85);
        const direction: Vector3 = horizontalDirection(phi)
          .multiplyScalar(ring.outwardLean)
          .addScaledVector(UP, -ring.droop)
          .normalize();
        const root: Vector3 = normal.multiplyScalar(DREADLOCK_ROOT_RADIUS);
        parts.push(createHairStrandGeometry(root, direction, length, 0.08, 0.065));
      });
    }

    return mergeHairParts(parts);
  }),
};

export default dreadlocks;
