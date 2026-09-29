// bee-trip.ts
//
// A bee's timetable. Every bee repeats a trip of its own length: a spell
// inside the hive, a flight out to a flower, a hover over it and a flight
// home — or, with no flower in reach, one lazy loop round the hive. Which
// trip a moment falls in, which flower that trip visits and how long each
// part lasts are all hashed from the hive, the bee's index and the trip
// number, so the timetable is a pure function of the clock.

import type { BlockCellPosition } from "@lorahworld/common/Blocks";
import { beeHash01, beeHiveSeed } from "./bee-hash";
import {
  writeBeeFlowerHead,
  writeBeeHiveCentre,
  type IBeePoint,
} from "./bee-flight-paths";

/** A hive's bees and where they can fly: the hive's cell and the flower cells in its reach. */
export interface IBeeFlightPlan {
  readonly hive: BlockCellPosition;
  readonly flowers: readonly BlockCellPosition[];
}

/** A bee's trip lasts about this long; each bee's is 0.85–1.15 times it. */
export const BEE_TRIP_SECONDS = 8 as const satisfies number;
/** How long a bee stays in the hive between trips, about (0.75–1.25 times it). */
export const BEE_INSIDE_SECONDS = 0.8 as const satisfies number;
/** How fast a bee flies to a flower and back (world units per second)... */
export const BEE_FLIGHT_SPEED = 2.4 as const satisfies number;
/** ...though a leg never takes less or more than these (seconds). */
export const BEE_MIN_FLIGHT_SECONDS = 0.9 as const satisfies number;
export const BEE_MAX_FLIGHT_SECONDS = 2.2 as const satisfies number;

/** Salts that keep a trip's separate choices independent. */
export const BEE_SALT = {
  period: 1,
  offset: 2,
  inside: 3,
  flower: 4,
  sway: 5,
  hover: 6,
  orbit_radius: 7,
  orbit_direction: 8,
  orbit_phase: 9,
  wobble: 10,
} as const satisfies Record<string, number>;

export type BeeTripPhase = "inside" | "outbound" | "hover" | "inbound" | "orbit";

/** Where a bee is in its timetable at one moment. */
export interface IBeeTrip {
  /** The hive's seed ({@link beeHiveSeed}). */
  seed: number;
  /** Which trip this is (counts up forever). */
  trip: number;
  /** This bee's trip length, and how far into this trip the moment is (seconds). */
  period: number;
  seconds: number;
  inside_seconds: number;
  /** One leg's length (seconds), out or back; 0 with no flower. */
  flight_seconds: number;
  hover_seconds: number;
  /** The flower this trip visits, or null for a loop round the hive. */
  flower: BlockCellPosition | null;
  phase: BeeTripPhase;
  /** Progress (0..1) through the current phase. */
  progress: number;
}

export function createBeeTrip(): IBeeTrip {
  return {
    seed: 0,
    trip: 0,
    period: BEE_TRIP_SECONDS,
    seconds: 0,
    inside_seconds: 0,
    flight_seconds: 0,
    hover_seconds: 0,
    flower: null,
    phase: "inside",
    progress: 0,
  };
}

const HIVE: IBeePoint = { x: 0, y: 0, z: 0 };
const HEAD: IBeePoint = { x: 0, y: 0, z: 0 };

/** How long one leg between a hive and a flower takes. */
export function beeFlightSeconds(hive: BlockCellPosition, flower: BlockCellPosition): number {
  writeBeeHiveCentre(hive, HIVE);
  writeBeeFlowerHead(flower, HEAD);
  const distance: number = Math.hypot(HEAD.x - HIVE.x, HEAD.y - HIVE.y, HEAD.z - HIVE.z);
  return Math.min(
    BEE_MAX_FLIGHT_SECONDS,
    Math.max(BEE_MIN_FLIGHT_SECONDS, distance / BEE_FLIGHT_SPEED),
  );
}

/**
 * Fill `out` with where bee `bee_index` of a hive is in its timetable at
 * `time` (seconds). Bees of one hive are spread round the trip by the
 * golden ratio (plus a nudge per hive), so they leave one after another
 * rather than in a swarm, and drift further apart since each keeps its own
 * trip length.
 */
export function writeBeeTrip(
  plan: IBeeFlightPlan,
  bee_index: number,
  time: number,
  out: IBeeTrip,
): IBeeTrip {
  const seed: number = beeHiveSeed(plan.hive);
  const period: number =
    BEE_TRIP_SECONDS * (0.85 + 0.3 * beeHash01(seed, bee_index, 0, BEE_SALT.period));
  const offset: number =
    (bee_index * 0.618034 + beeHash01(seed, 0, 0, BEE_SALT.offset)) % 1;
  const cycles: number = time / period + offset;
  const trip: number = Math.floor(cycles);
  out.seed = seed;
  out.trip = trip;
  out.period = period;
  out.seconds = (cycles - trip) * period;
  out.inside_seconds =
    BEE_INSIDE_SECONDS * (0.75 + 0.5 * beeHash01(seed, bee_index, trip, BEE_SALT.inside));
  const { flowers } = plan;
  if (flowers.length === 0) {
    out.flower = null;
    out.flight_seconds = 0;
    out.hover_seconds = 0;
  } else {
    const pick: number = beeHash01(seed, bee_index, trip, BEE_SALT.flower);
    const flower: BlockCellPosition = flowers[Math.floor(pick * flowers.length)]!;
    out.flower = flower;
    out.flight_seconds = beeFlightSeconds(plan.hive, flower);
    out.hover_seconds = Math.max(0, period - out.inside_seconds - 2 * out.flight_seconds);
  }
  let s: number = out.seconds;
  if (s < out.inside_seconds) {
    out.phase = "inside";
    out.progress = s / out.inside_seconds;
    return out;
  }
  s -= out.inside_seconds;
  if (out.flower === null) {
    out.phase = "orbit";
    out.progress = Math.min(1, s / (period - out.inside_seconds));
  } else if (s < out.flight_seconds) {
    out.phase = "outbound";
    out.progress = s / out.flight_seconds;
  } else if (s - out.flight_seconds < out.hover_seconds) {
    out.phase = "hover";
    out.progress = (s - out.flight_seconds) / out.hover_seconds;
  } else {
    out.phase = "inbound";
    out.progress = Math.min(1, (s - out.flight_seconds - out.hover_seconds) / out.flight_seconds);
  }
  return out;
}

/** {@link writeBeeTrip} into a fresh record (for tests and tools; the frame loop reuses one). */
export function beeTripAt(plan: IBeeFlightPlan, bee_index: number, time: number): IBeeTrip {
  return writeBeeTrip(plan, bee_index, time, createBeeTrip());
}

/** The clock time (seconds) at which a trip of a bee begins. */
export function beeTripStartTime(plan: IBeeFlightPlan, bee_index: number, trip: number): number {
  const { period, seconds, trip: current } = beeTripAt(plan, bee_index, 0);
  return (trip - current) * period - seconds;
}
