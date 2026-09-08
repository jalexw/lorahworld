import {
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { angleFromFace, headDirection, UP } from "./head-space";
import { mergeHairParts } from "./merge";

/**
 * A ring of evenly spaced points around the head at one polar angle. Points
 * that would fall over the face (closer to it than `frontalGap`) are skipped.
 */
export interface HairRing {
  /** Polar angle down from the top of the head, in radians. */
  theta: number;
  /** How many evenly spaced points to place around the ring. */
  count: number;
  /** Azimuth of the first point, so neighbouring rings can interleave. */
  phiOffset?: number;
  /**
   * Half-width of the bare arc kept in front of the face, in radians. Points
   * inside it are dropped so the hairline stops above the eyes.
   */
  frontalGap?: number;
}

export function forEachRingDirection(
  ring: HairRing,
  visit: (direction: Vector3, phi: number, index: number) => void,
): void {
  const step: number = (Math.PI * 2) / ring.count;
  const phiOffset: number = ring.phiOffset ?? 0;
  const frontalGap: number = ring.frontalGap ?? 0;

  for (let index = 0; index < ring.count; index++) {
    const phi: number = phiOffset + step * index;

    if (angleFromFace(phi) < frontalGap) {
      continue;
    }

    visit(headDirection(ring.theta, phi), phi, index);
  }
}

/** A round clump of hair (a curl, a bun, a bead of a ponytail). */
export function createHairClumpGeometry(
  center: Vector3,
  radius: number,
  detail: number = 8,
): BufferGeometry {
  return new SphereGeometry(radius, detail, Math.max(4, detail - 2)).translate(
    center.x,
    center.y,
    center.z,
  );
}

/**
 * A tapered cone of hair (a spike) rooted at `root`, pointing along
 * `direction` for `length`.
 */
export function createHairSpikeGeometry(
  root: Vector3,
  direction: Vector3,
  length: number,
  baseRadius: number,
): BufferGeometry {
  const unit: Vector3 = direction.clone().normalize();
  const center: Vector3 = root.clone().addScaledVector(unit, length / 2);
  const spike: BufferGeometry = new ConeGeometry(baseRadius, length, 7);
  // Cones point along +y, so rotate each one onto its direction.
  spike.applyQuaternion(new Quaternion().setFromUnitVectors(UP, unit));
  return spike.translate(center.x, center.y, center.z);
}

/**
 * A rounded strand of hair (a lock, a dreadlock, a tail segment) rooted at
 * `root`, running along `direction` for `length`, `rootRadius` thick at the
 * root and `tipRadius` at the tip.
 */
export function createHairStrandGeometry(
  root: Vector3,
  direction: Vector3,
  length: number,
  rootRadius: number,
  tipRadius: number,
): BufferGeometry {
  const unit: Vector3 = direction.clone().normalize();
  const center: Vector3 = root.clone().addScaledVector(unit, length / 2);
  // Cylinders run along +y from radiusBottom to radiusTop; the tip is +y.
  const strand: BufferGeometry = new CylinderGeometry(
    tipRadius,
    rootRadius,
    length,
    7,
    1,
    false,
  );
  strand.applyQuaternion(new Quaternion().setFromUnitVectors(UP, unit));
  const parts: BufferGeometry[] = [
    strand.translate(center.x, center.y, center.z),
    // Rounded tip so the strand does not end in a flat disc.
    createHairClumpGeometry(
      root.clone().addScaledVector(unit, length),
      tipRadius,
      6,
    ),
  ];
  return mergeHairParts(parts);
}
