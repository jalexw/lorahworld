// bee-flight.ts
//
// Where a bee is and which way it faces at a moment: its timetable
// (`bee-trip.ts`) laid onto the path shapes (`bee-flight-paths.ts`). A pure
// function of the hive, the flowers in its reach, the bee's index and the
// clock, so the frame loop keeps no per-bee state, a bee never drifts, and
// the tests can ask where any bee is at any time.

import { beeHash01 } from "./bee-hash";
import {
  addBeeWobble,
  beeArcLift,
  beeFlightEase,
  BEE_ARC_SWAY_PER_UNIT,
  BEE_ORBIT_MAX_RADIUS,
  BEE_ORBIT_MIN_RADIUS,
  writeBeeArcPoint,
  writeBeeFlowerHead,
  writeBeeHiveCentre,
  writeBeeHoverOffset,
  writeBeeOrbitOffset,
  type IBeePoint,
} from "./bee-flight-paths";
import {
  BEE_SALT,
  createBeeTrip,
  writeBeeTrip,
  type IBeeFlightPlan,
  type IBeeTrip,
} from "./bee-trip";

/** How far ahead (seconds) the path is read to find which way a bee is flying. */
export const BEE_HEADING_LOOKAHEAD_SECONDS = 0.05 as const satisfies number;
/** A bee tips its nose up or down at most this far (radians). */
export const BEE_MAX_PITCH = 0.5 as const satisfies number;
/** Share of a leg over which the buzz fades in leaving the hive (and out arriving). */
const BEE_WOBBLE_FADE_SHARE = 0.25;

/** One bee at one moment. */
export interface IBeeFlightSample extends IBeePoint {
  /** False while the bee is inside its hive (nothing to draw). */
  visible: boolean;
  /** Heading about the vertical axis: 0 faces +z, π/2 faces +x. */
  yaw: number;
  /** Nose up (positive) or down, clamped to ±{@link BEE_MAX_PITCH}. */
  pitch: number;
}

export function createBeeFlightSample(): IBeeFlightSample {
  return { x: 0, y: 0, z: 0, visible: false, yaw: 0, pitch: 0 };
}

// Scratch for the frame loop: every field is written before it is read, so
// the functions stay pure while allocating nothing.
const TRIP: IBeeTrip = createBeeTrip();
const HIVE: IBeePoint = { x: 0, y: 0, z: 0 };
const HEAD: IBeePoint = { x: 0, y: 0, z: 0 };
const OFFSET: IBeePoint = { x: 0, y: 0, z: 0 };
const AHEAD: IBeePoint = { x: 0, y: 0, z: 0 };

/** A leg between the hive and a flower, `forward` = outbound. */
function writeLegPoint(trip: IBeeTrip, bee_index: number, forward: boolean, out: IBeePoint): void {
  const distance: number = Math.hypot(HEAD.x - HIVE.x, HEAD.y - HIVE.y, HEAD.z - HIVE.z);
  const lift: number = beeArcLift(distance);
  // The same sway both ways bows the legs to opposite sides of the line,
  // so a trip traces a loop rather than retracing itself
  const sway: number =
    (beeHash01(trip.seed, bee_index, trip.trip, BEE_SALT.sway) * 2 - 1) *
    BEE_ARC_SWAY_PER_UNIT *
    distance;
  const s: number = beeFlightEase(trip.progress);
  if (forward) {
    writeBeeArcPoint(HIVE, HEAD, lift, sway, s, out);
  } else {
    writeBeeArcPoint(HEAD, HIVE, lift, sway, s, out);
  }
}

/**
 * The smooth path (no buzz) of a bee at `time`, written into `out`.
 * Returns how much buzz to lay over it (0..1), or -1 while the bee is
 * inside its hive.
 */
function writeBeePath(
  plan: IBeeFlightPlan,
  bee_index: number,
  time: number,
  out: IBeePoint,
): number {
  const trip: IBeeTrip = writeBeeTrip(plan, bee_index, time, TRIP);
  writeBeeHiveCentre(plan.hive, HIVE);
  if (trip.phase === "inside") {
    out.x = HIVE.x;
    out.y = HIVE.y;
    out.z = HIVE.z;
    return -1;
  }
  if (trip.phase === "orbit") {
    const radius: number =
      BEE_ORBIT_MIN_RADIUS +
      (BEE_ORBIT_MAX_RADIUS - BEE_ORBIT_MIN_RADIUS) *
        beeHash01(trip.seed, bee_index, trip.trip, BEE_SALT.orbit_radius);
    const direction: number =
      beeHash01(trip.seed, bee_index, trip.trip, BEE_SALT.orbit_direction) < 0.5 ? -1 : 1;
    const phase: number =
      beeHash01(trip.seed, bee_index, trip.trip, BEE_SALT.orbit_phase) * Math.PI * 2;
    const seconds: number = trip.seconds - trip.inside_seconds;
    writeBeeOrbitOffset(trip.progress, seconds, radius, direction, phase, OFFSET);
    out.x = HIVE.x + OFFSET.x;
    out.y = HIVE.y + OFFSET.y;
    out.z = HIVE.z + OFFSET.z;
    return Math.min(
      1,
      trip.progress / BEE_WOBBLE_FADE_SHARE,
      (1 - trip.progress) / BEE_WOBBLE_FADE_SHARE,
    );
  }
  writeBeeFlowerHead(trip.flower!, HEAD);
  if (trip.phase === "hover") {
    const phase: number = beeHash01(trip.seed, bee_index, trip.trip, BEE_SALT.hover) * Math.PI * 2;
    writeBeeHoverOffset(trip.progress, time, phase, OFFSET);
    out.x = HEAD.x + OFFSET.x;
    out.y = HEAD.y + OFFSET.y;
    out.z = HEAD.z + OFFSET.z;
    return 1;
  }
  const outbound: boolean = trip.phase === "outbound";
  writeLegPoint(trip, bee_index, outbound, out);
  const from_hive: number = outbound ? trip.progress : 1 - trip.progress;
  return Math.min(1, from_hive / BEE_WOBBLE_FADE_SHARE);
}

/**
 * Bee `bee_index` of a hive at `time` (seconds): its position (the path
 * plus its buzz), whether it is out of the hive at all, and its heading —
 * taken along the smooth path a moment ahead, so the buzz jitters the bee
 * without spinning it. A bee that is momentarily still keeps the heading
 * already in `out`.
 */
export function sampleBeeFlight(
  plan: IBeeFlightPlan,
  bee_index: number,
  time: number,
  out: IBeeFlightSample,
): IBeeFlightSample {
  const wobble: number = writeBeePath(plan, bee_index, time, out);
  out.visible = wobble >= 0;
  if (!out.visible) {
    return out;
  }
  // The hive's seed, read before the look-ahead below reuses the scratch
  const seed: number = TRIP.seed;
  writeBeePath(plan, bee_index, time + BEE_HEADING_LOOKAHEAD_SECONDS, AHEAD);
  const dx: number = AHEAD.x - out.x;
  const dy: number = AHEAD.y - out.y;
  const dz: number = AHEAD.z - out.z;
  const horizontal: number = Math.hypot(dx, dz);
  if (horizontal > 1e-6) {
    out.yaw = Math.atan2(dx, dz);
  }
  if (horizontal + Math.abs(dy) > 1e-6) {
    const pitch: number = Math.atan2(dy, horizontal);
    out.pitch = Math.max(-BEE_MAX_PITCH, Math.min(BEE_MAX_PITCH, pitch));
  }
  const phase: number = beeHash01(seed, bee_index, 0, BEE_SALT.wobble) * Math.PI * 2;
  addBeeWobble(time, phase, wobble, out);
  return out;
}
