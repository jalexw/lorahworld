// flock-path.ts
//
// The point a flock wheels round: a slow, looping wander about the spot it
// gathered over — two circles of different speeds summed, so it sweeps in
// broad arcs and doubles back rather than orbiting — rising and falling a
// little over the ground. A pure function of the flock's roll and the
// world's clock, so every client's flock follows the same path; the birds
// themselves flock round it (`boids.ts`).

import type { IBirdKindDefinition } from "../bird-kinds";
import { lerpRange } from "../world-cell-rolls";
import type { IFlockSpawn } from "./flock-spawns";

export interface IFlockPath {
  readonly anchor_x: number;
  readonly anchor_z: number;
  /** How far the wander reaches from the anchor. */
  readonly radius: number;
  /** Radians per second of the main circle (negative: clockwise). */
  readonly omega: number;
  readonly phase_a: number;
  readonly phase_b: number;
  readonly phase_c: number;
  /** The height over the ground it cruises at, and how far it rises and falls about it. */
  readonly height: number;
  readonly height_swing: number;
  /** When the path starts (the flock's arrival), in world seconds. */
  readonly start_s: number;
}

export interface IPathPoint {
  x: number;
  z: number;
  /** Height above the ground under the point. */
  height: number;
}

/** The share of its cruising speed a flock's path moves at (the birds weave about it faster). */
export const FLOCK_PATH_SPEED_SHARE = 0.8 as const satisfies number;

export function createFlockPath(spawn: IFlockSpawn, kind: IBirdKindDefinition): IFlockPath {
  const { flight } = kind;
  // Phases and the wander's size and direction from the flock's seed
  const s: number = spawn.seed;
  const fraction = (shift: number): number => ((s >>> shift) & 0xff) / 256;
  const radius: number = flight.wander_radius * (0.7 + 0.6 * fraction(0));
  const direction: number = fraction(8) < 0.5 ? -1 : 1;
  return {
    anchor_x: spawn.anchor_x,
    anchor_z: spawn.anchor_z,
    radius,
    omega: (direction * FLOCK_PATH_SPEED_SHARE * flight.cruise_speed) / radius,
    phase_a: fraction(16) * Math.PI * 2,
    phase_b: fraction(24) * Math.PI * 2,
    phase_c: fraction(4) * Math.PI * 2,
    height: lerpRange(spawn.height_roll, flight.cruise_height),
    height_swing: Math.min(2.5, (flight.cruise_height[1] - flight.cruise_height[0]) / 3),
    start_s: spawn.start_s,
  };
}

/** Where the path is at a moment of the world's clock, written into `out`. */
export function flockPathPoint(path: IFlockPath, time_s: number, out: IPathPoint): IPathPoint {
  // Seconds since the flock's arrival, so the angles stay small and precise
  const t: number = time_s - path.start_s;
  const a: number = path.omega * t + path.phase_a;
  const b: number = path.omega * 2.3 * t + path.phase_b;
  out.x = path.anchor_x + path.radius * (0.75 * Math.cos(a) + 0.25 * Math.cos(b));
  out.z = path.anchor_z + path.radius * (0.75 * Math.sin(a) + 0.25 * Math.sin(b * 0.74 + path.phase_c));
  out.height = path.height + path.height_swing * Math.sin(Math.abs(path.omega) * 0.37 * t + path.phase_c);
  return out;
}
