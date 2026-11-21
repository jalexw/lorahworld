import { Matrix4, Quaternion, Vector3 } from "three";
import type { HairStyle } from "@lorahworld/common/player";
import { fitRadiiOverHair, getHairReachMap, hairHeightAt, hairReachToward } from "./hair-fit";

/**
 * Where the pieces worn on the hair sit, in head space, fitted to a hair
 * style (`hair-fit.ts`): bands laid over the top of the head from one side
 * to the other, rings round it, and single pieces (a bow) set on it at a
 * point. Every fit is measured once per hair style and shared.
 */

/** A band over the head from side to side: an arc in a plane through the ears, leaned back (or forward, negative) by `tilt`. */
export interface IHeadArc {
  /** How far the band's plane leans back from upright (radians). */
  readonly tilt: number;
  /** How far down each side from the top it reaches (radians from straight up). */
  readonly reach: number;
  /** How far out it sits beyond the hair (its own half thickness and a little). */
  readonly clearance: number;
}

/** Samples along an arc, and the spread of hair looked at round each. */
const ARC_SAMPLES: number = 41;
const ARC_SPREAD: number = 0.09;
const ARC_WINDOW: number = 3;

/** The direction of the arc `along` (−1 one end, +1 the other) of the way down its sides. */
export function headArcDirection(arc: IHeadArc, along: number): Vector3 {
  const s: number = along * arc.reach;
  return new Vector3(Math.sin(s), Math.cos(s) * Math.cos(arc.tilt), -Math.cos(s) * Math.sin(arc.tilt));
}

const ARC_FITS = new Map<string, Vector3[]>();

/** The arc's points laid over a hair style, from its left end (−x) to its right. */
export function fitHeadArc(arc: IHeadArc, hairStyle: HairStyle): Vector3[] {
  const key: string = `${hairStyle}|${arc.tilt}|${arc.reach}|${arc.clearance}`;
  let points: Vector3[] | undefined = ARC_FITS.get(key);
  if (!points) {
    const directions: Vector3[] = Array.from({ length: ARC_SAMPLES }, (_, index) =>
      headArcDirection(arc, (index / (ARC_SAMPLES - 1)) * 2 - 1),
    );
    const radii: number[] = fitRadiiOverHair(getHairReachMap(hairStyle), directions, ARC_SPREAD, arc.clearance, ARC_WINDOW);
    points = directions.map((direction, index) => direction.multiplyScalar(radii[index]!));
    ARC_FITS.set(key, points);
  }
  return points;
}

/** A ring round the head: `angle` out from an axis leaned forward by `tilt` (a wreath, lower over the brow than behind). */
export interface IHeadRing {
  readonly angle: number;
  readonly tilt: number;
  readonly clearance: number;
}

const RING_SAMPLES: number = 48;

/** The direction round the ring at `phi` (0 at the front, toward +x). */
export function headRingDirection(ring: IHeadRing, phi: number): Vector3 {
  const axis = new Vector3(0, Math.cos(ring.tilt), Math.sin(ring.tilt));
  const front = new Vector3(0, -Math.sin(ring.tilt), Math.cos(ring.tilt));
  const side = new Vector3(1, 0, 0);
  return axis
    .multiplyScalar(Math.cos(ring.angle))
    .add(front.multiplyScalar(Math.sin(ring.angle) * Math.cos(phi)))
    .add(side.multiplyScalar(Math.sin(ring.angle) * Math.sin(phi)));
}

const RING_FITS = new Map<string, Vector3[]>();

/** The ring's points set round a hair style, from the front round toward +x. */
export function fitHeadRing(ring: IHeadRing, hairStyle: HairStyle): Vector3[] {
  const key: string = `${hairStyle}|${ring.angle}|${ring.tilt}|${ring.clearance}`;
  let points: Vector3[] | undefined = RING_FITS.get(key);
  if (!points) {
    const directions: Vector3[] = Array.from({ length: RING_SAMPLES }, (_, index) =>
      headRingDirection(ring, (index / RING_SAMPLES) * Math.PI * 2),
    );
    const radii: number[] = fitRadiiOverHair(getHairReachMap(hairStyle), directions, ARC_SPREAD, ring.clearance, 3, true);
    points = directions.map((direction, index) => direction.multiplyScalar(radii[index]!));
    RING_FITS.set(key, points);
  }
  return points;
}

/** Where a piece set on the hair at a point sits, and how it is turned: its face out from the head, its top up. */
export interface IHeadSeat {
  readonly position: Vector3;
  readonly quaternion: Quaternion;
}

/**
 * Seat a piece on the hair facing out along `direction`, clear of every
 * lock within `spread` of it by `clearance` — turned so its +z faces out
 * and its +y leans as near straight up as the head's surface allows.
 */
export function seatOnHair(
  hairStyle: HairStyle,
  direction: Vector3,
  spread: number,
  clearance: number,
): IHeadSeat {
  const out: Vector3 = direction.clone().normalize();
  const radius: number = hairReachToward(getHairReachMap(hairStyle), out, spread) + clearance;
  const up = new Vector3(0, 1, 0).addScaledVector(out, -out.y);
  if (up.lengthSq() < 1e-6) {
    up.set(0, 0, -1);
  }
  up.normalize();
  const right: Vector3 = new Vector3().crossVectors(up, out).normalize();
  const basis = new Matrix4().makeBasis(right, up, out);
  return {
    position: out.clone().multiplyScalar(radius),
    quaternion: new Quaternion().setFromRotationMatrix(basis),
  };
}

const CROWN_SEATS = new Map<string, number>();

/**
 * How far round from the front a crown rests on the hair: its front and
 * sides. Behind that a bun or a ponytail's root may stand up through it, as
 * it would on someone who wears a crown in front of their bun.
 */
export const CROWN_REST_REACH: number = (115 * Math.PI) / 180;

/**
 * The height a ring this wide (a crown's base) comes to rest at, set level
 * on top of a hair style: on the highest of the hair round its front and
 * sides (see {@link CROWN_REST_REACH}).
 */
export function crownSeatHeight(hairStyle: HairStyle, radius: number): number {
  const key: string = `${hairStyle}|${radius}`;
  let height: number | undefined = CROWN_SEATS.get(key);
  if (height === undefined) {
    const map = getHairReachMap(hairStyle);
    height = 0;
    for (let step = -8; step <= 8; step++) {
      const phi: number = (step / 8) * CROWN_REST_REACH;
      height = Math.max(height, hairHeightAt(map, radius, phi, 0.06));
    }
    CROWN_SEATS.set(key, height);
  }
  return height;
}
