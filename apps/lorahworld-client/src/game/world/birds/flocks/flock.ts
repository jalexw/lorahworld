// flock.ts
//
// One flock in the sky: its birds, flocking (`boids.ts`) round the point
// its path has reached (`flock-path.ts`) at a height over the ground under
// it, stepped at a fixed rate on the world's clock. A new flock is laid out
// round its path a few seconds back and simulated forward, so it is already
// in shape when it comes into view. At dusk a roosting kind's target slides
// from its path to its nest, its formation closing up, and each bird that
// reaches the nest settles into it. Each bird also flaps in bouts and
// glides between them, and banks into its turns. Pure (the floor is
// injected); allocates only when a flock is made.

import type { IBirdKindDefinition } from "../bird-kinds";
import { seededStream } from "../../atmosphere/atmosphere-hash";
import { rollInRange } from "../world-cell-rolls";
import { refreshBoidFloors, stepBoids, type IBoid, type IBoidTarget, type IBoidsParams } from "./boids";
import { createFlockPath, flockPathPoint, type IFlockPath, type IPathPoint } from "./flock-path";
import { placeFormation, turnFormation, type IFormationBird } from "./flock-formation";
import { settleRoostingBirds, stepFlockBirds } from "./flock-bird-steps";
import type { IFlockSpawn } from "./flock-spawns";

/** The simulation's fixed step, in world seconds. */
export const FLOCK_STEP_SECONDS = 0.05 as const satisfies number;
/** How far back a new flock is laid out and simulated from. */
export const FLOCK_WARMUP_SECONDS = 5 as const satisfies number;
/** The most a frame steps a flock through; further behind (a hidden tab), it skips ahead. */
export const FLOCK_MAX_CATCH_UP_SECONDS = 1 as const satisfies number;
/** Each bird looks at the floor under it once in this many steps (five times a second). */
export const BOID_FLOOR_REFRESH_STEPS = 4 as const satisfies number;
/** How high a leaving flock climbs away as it goes. */
export const FLOCK_DEPARTURE_CLIMB = 12 as const satisfies number;

export type TFloorSampler = (x: number, z: number) => number | null;

export interface IFlockBird extends IBoid, IFormationBird {
  /** A fraction of its own, for its wingbeat, its glides and its drift through the flock. */
  readonly seed: number;
  flap_phase: number;
  /** 1 flapping, 0 gliding, eased between. */
  flap_mix: number;
  bank: number;
  /** How far it has settled into its nest (shrinking out of sight), in [0, 1]. */
  settle: number;
}

export interface IFlockState {
  readonly spawn: IFlockSpawn;
  readonly kind: IBirdKindDefinition;
  readonly path: IFlockPath;
  readonly params: IBoidsParams;
  readonly birds: IFlockBird[];
  /** World seconds simulated up to, and the steps taken. */
  sim_time: number;
  steps: number;
  /** The floor under the path point, eased (so a chunk streaming in never jolts the flock). */
  floor: number;
  /** How much of the flock shows, in [0, 1] (arriving, leaving, at the edge of view). */
  presence: number;
  /** Leaving for good (its time is up, or the weather or the dusk drove it off): climbing away, flapping hard. */
  leaving: boolean;
  /** The nest it comes home to at dusk (its cell's floor centre), or null. */
  nest: readonly [number, number, number] | null;
  /** How strongly it is drawn home now, in [0, 1]. */
  roost: number;
  /** The way its cluster faces (`flock-formation.ts`). */
  heading: number;
  readonly target: IBoidTarget;
  readonly point: IPathPoint;
}

export function flockBoidsParams(kind: IBirdKindDefinition): IBoidsParams {
  const { flight, look } = kind;
  return {
    speed: flight.cruise_speed,
    min_speed: flight.cruise_speed * 0.55,
    max_speed: flight.cruise_speed * 1.5,
    agility: flight.agility,
    separation: look.wingspan * 1.6,
    neighbour_radius: look.wingspan * 7,
    clearance: Math.max(2, flight.cruise_height[0] * 0.5),
  };
}

/** Update the flock's target for a moment: its path (or its nest at dusk), over the floor. */
function aimFlock(flock: IFlockState, time_s: number, floorAt: TFloorSampler, dt: number): void {
  const point = flockPathPoint(flock.path, time_s, flock.point);
  const floor: number | null = floorAt(point.x, point.z);
  if (floor !== null) {
    flock.floor += (floor - flock.floor) * Math.min(1, dt * 1.5);
  }
  const climb: number = flock.leaving ? (1 - flock.presence) * FLOCK_DEPARTURE_CLIMB : 0;
  const r: number = flock.nest ? flock.roost : 0;
  const nest = flock.nest ?? [0, 0, 0];
  const { target } = flock;
  const x: number = point.x + (nest[0] - point.x) * r;
  const z: number = point.z + (nest[2] - point.z) * r;
  // (A flock coming home settles rather than climbing away)
  const y: number =
    flock.floor + point.height + climb * (1 - r) + (nest[1] + 0.4 - (flock.floor + point.height)) * r;
  // Its velocity from where it was a step ago (none for a flock's very first aim)
  const first: boolean = dt <= 0;
  target.vx = first ? 0 : (x - target.x) / dt;
  target.vy = first ? 0 : (y - target.y) / dt;
  target.vz = first ? 0 : (z - target.z) / dt;
  target.x = x;
  target.y = y;
  target.z = z;
  target.spread = 1 - r;
}

export function createFlock(
  spawn: IFlockSpawn,
  kind: IBirdKindDefinition,
  now_s: number,
  floorAt: TFloorSampler,
): IFlockState {
  const path = createFlockPath(spawn, kind);
  const random = seededStream(spawn.seed ^ 0x0b1d_5eed);
  const count: number = rollInRange(spawn.size_roll, kind.flock_size);
  const spread: number = 1.2 + 0.35 * count + kind.look.wingspan;
  const start: number = Math.max(spawn.start_s, now_s - FLOCK_WARMUP_SECONDS);
  const flock: IFlockState = {
    spawn,
    kind,
    path,
    params: flockBoidsParams(kind),
    birds: [],
    sim_time: start,
    steps: 0,
    floor: floorAt(spawn.anchor_x, spawn.anchor_z) ?? 0,
    presence: 0,
    leaving: false,
    nest: null,
    roost: 0,
    heading: 0,
    target: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spread: 1 },
    point: { x: 0, z: 0, height: 0 },
  };
  aimFlock(flock, start, floorAt, 0);
  // Heading along the path
  const ahead = flockPathPoint(path, start + 0.5, { x: 0, z: 0, height: 0 });
  const vx: number = (ahead.x - flock.point.x) * 2;
  const vz: number = (ahead.z - flock.point.z) * 2;
  flock.heading = Math.atan2(vx, vz);
  for (let i = 0; i < count; i++) {
    const angle: number = random() * Math.PI * 2;
    const reach: number = Math.sqrt(random()) * spread;
    // A cluster a little longer than it is wide
    const hx: number = Math.cos(angle) * reach * 0.8;
    const hz: number = Math.sin(angle) * reach * 1.2;
    const hy: number = (random() - 0.5) * 2;
    flock.birds.push({
      x: flock.target.x + hx,
      y: flock.target.y + hy,
      z: flock.target.z + hz,
      vx: vx + (random() - 0.5),
      vy: 0,
      vz: vz + (random() - 0.5),
      hx,
      hy,
      hz,
      ox: hx,
      oy: hy,
      oz: hz,
      turn_rate: 0,
      settled: false,
      floor: flock.floor,
      seed: random(),
      flap_phase: random() * Math.PI * 2,
      flap_mix: 1,
      bank: 0,
      settle: 0,
    });
  }
  advanceFlock(flock, now_s, floorAt, FLOCK_WARMUP_SECONDS);
  return flock;
}

/**
 * Step the flock on to `now_s` in fixed steps (at most `max_catch_up`
 * seconds of them; further behind, the clock skips ahead).
 */
export function advanceFlock(
  flock: IFlockState,
  now_s: number,
  floorAt: TFloorSampler,
  max_catch_up: number = FLOCK_MAX_CATCH_UP_SECONDS,
): void {
  if (now_s - flock.sim_time > max_catch_up) {
    flock.sim_time = now_s - max_catch_up;
    aimFlock(flock, flock.sim_time, floorAt, 0); // no lurch from the skipped stretch
  }
  while (flock.sim_time + FLOCK_STEP_SECONDS <= now_s) {
    flock.sim_time += FLOCK_STEP_SECONDS;
    aimFlock(flock, flock.sim_time, floorAt, FLOCK_STEP_SECONDS);
    flock.heading = turnFormation(flock.heading, flock.target.vx, flock.target.vz, FLOCK_STEP_SECONDS);
    placeFormation(flock.birds, flock.heading, flock.sim_time - flock.spawn.start_s);
    refreshBoidFloors(flock.birds, flock.steps++, BOID_FLOOR_REFRESH_STEPS, floorAt);
    stepBoids(flock.birds, flock.target, flock.params, FLOCK_STEP_SECONDS);
    settleRoostingBirds(flock);
    stepFlockBirds(flock, flock.sim_time, FLOCK_STEP_SECONDS);
  }
}
