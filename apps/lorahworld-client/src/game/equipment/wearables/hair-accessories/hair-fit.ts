import { Vector3, type BufferGeometry } from "three";
import type { HairStyle } from "@lorahworld/common/player";
import { getHairStyle } from "@/game/character/CharacterModel/hair-style-registry";
import { HEAD_RADIUS } from "@/game/character/CharacterModel/hair-geometry/head-space";

/**
 * How far out a hair style reaches in every direction from the head's
 * centre, in head space: what the pieces worn *on* the hair — a headband, a
 * bow, a crown — are seated on, so each sits on the wearer's own hair (out
 * on an afro, close on a buzz cut, on the bare head when bald) rather than
 * floating over it or sinking into it. Hats do the opposite and press the
 * hair down under them (`hair-under-hat.ts`).
 *
 * The reach is binned by direction — polar angle down from straight up,
 * azimuth from the face toward +x, like `head-space.ts` — keeping the
 * furthest hair vertex in each bin; never less than the head itself.
 */

const THETA_BINS: number = 48;
const PHI_BINS: number = 96;

export interface IHairReachMap {
  readonly reach: Float32Array;
}

const REACH_MAPS = new Map<HairStyle, IHairReachMap>();

function thetaBin(theta: number): number {
  return Math.min(THETA_BINS - 1, Math.max(0, Math.floor((theta / Math.PI) * THETA_BINS)));
}

function phiBin(phi: number): number {
  const wrapped: number = ((phi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.min(PHI_BINS - 1, Math.floor((wrapped / (Math.PI * 2)) * PHI_BINS));
}

/** Bin every vertex of a head-space geometry by direction, keeping the furthest. */
export function createHairReachMap(geometry: BufferGeometry | null): IHairReachMap {
  const reach = new Float32Array(THETA_BINS * PHI_BINS).fill(HEAD_RADIUS);
  if (geometry) {
    const positions = geometry.getAttribute("position");
    for (let index = 0; index < positions.count; index++) {
      const x: number = positions.getX(index);
      const y: number = positions.getY(index);
      const z: number = positions.getZ(index);
      const radius: number = Math.hypot(x, y, z);
      if (radius < 1e-6) {
        continue;
      }
      const bin: number = thetaBin(Math.acos(Math.max(-1, Math.min(1, y / radius)))) * PHI_BINS + phiBin(Math.atan2(x, z));
      reach[bin] = Math.max(reach[bin]!, radius);
    }
  }
  return { reach };
}

/** A hair style's reach map, measured once from its geometry and shared. */
export function getHairReachMap(hairStyle: HairStyle): IHairReachMap {
  let map: IHairReachMap | undefined = REACH_MAPS.get(hairStyle);
  if (!map) {
    map = createHairReachMap(getHairStyle(hairStyle).getGeometry());
    REACH_MAPS.set(hairStyle, map);
  }
  return map;
}

/**
 * How far the hair (or the head) reaches toward `direction`, looking a
 * `spread` (radians) round it: a piece this wide is seated clear of every
 * lock beneath it.
 */
export function hairReachToward(map: IHairReachMap, direction: Vector3, spread: number): number {
  const unit: Vector3 = direction.clone().normalize();
  const theta: number = Math.acos(Math.max(-1, Math.min(1, unit.y)));
  const phi: number = Math.atan2(unit.x, unit.z);
  const thetaReach: number = Math.ceil((spread / Math.PI) * THETA_BINS) + 1;
  let furthest: number = HEAD_RADIUS;
  const fromTheta: number = Math.max(0, thetaBin(theta) - thetaReach);
  const toTheta: number = Math.min(THETA_BINS - 1, thetaBin(theta) + thetaReach);
  for (let row = fromTheta; row <= toTheta; row++) {
    const rowTheta: number = ((row + 0.5) / THETA_BINS) * Math.PI;
    const around: number = Math.max(0.05, Math.sin(rowTheta));
    const phiReach: number = Math.min(PHI_BINS / 2, Math.ceil((spread / around / (Math.PI * 2)) * PHI_BINS) + 1);
    const center: number = phiBin(phi);
    for (let offset = -phiReach; offset <= phiReach; offset++) {
      const column: number = (center + offset + PHI_BINS) % PHI_BINS;
      furthest = Math.max(furthest, map.reach[row * PHI_BINS + column]!);
    }
  }
  return furthest;
}

/**
 * Radii seating a piece along a run of directions on the hair: each the
 * hair's reach there plus `clearance`, then evened out along the run — a
 * running maximum, then a running mean over no more samples — so the piece
 * runs smoothly over the locks without dipping into any of them.
 */
export function fitRadiiOverHair(
  map: IHairReachMap,
  directions: readonly Vector3[],
  spread: number,
  clearance: number,
  window: number,
  closed: boolean = false,
): number[] {
  const count: number = directions.length;
  const raw: number[] = directions.map((direction) => hairReachToward(map, direction, spread) + clearance);
  const at = (values: number[], index: number): number =>
    closed ? values[(index + count) % count]! : values[Math.max(0, Math.min(count - 1, index))]!;
  const dilated: number[] = raw.map((_, index) => {
    let value: number = 0;
    for (let offset = -window; offset <= window; offset++) value = Math.max(value, at(raw, index + offset));
    return value;
  });
  return dilated.map((_, index) => {
    let sum: number = 0;
    for (let offset = -window; offset <= window; offset++) sum += at(dilated, index + offset);
    return sum / (window * 2 + 1);
  });
}

/**
 * How high the hair (or the head) stands at a horizontal distance from the
 * head's axis, at azimuth `phi`: where a ring of that radius set down over
 * the head comes to rest.
 */
export function hairHeightAt(map: IHairReachMap, radius: number, phi: number, spread: number): number {
  const point = new Vector3();
  for (let y = 1.8; y > -0.2; y -= 0.005) {
    point.set(radius * Math.sin(phi), y, radius * Math.cos(phi));
    if (point.length() <= hairReachToward(map, point, spread)) {
      return y;
    }
  }
  return 0;
}
