// butterfly-flight.ts
//
// Where a butterfly is, which way it faces and how its wings stand at a
// moment. Each one loops round its flower on its own lazy figure — rising
// and dipping, with a jittery flutter on top — and every so often settles
// on the flower's head for a while, wings held up and slowly opening,
// before taking off again. A pure function of its host and the clock: the
// frame loop keeps no per-butterfly state.

import { fract, lerpAngle, smoothstep } from "../shared/life-math";
import { atmosphereHash01 } from "@/game/world/atmosphere/atmosphere-hash";
import type { IButterflyHost } from "./butterfly-hosts";

/** Seconds per round of flying and perching, at least and at most. */
export const BUTTERFLY_CYCLE_SECONDS: readonly [number, number] = [10, 18];
/** Where in the round it lands, sits fully, takes off and is aloft again. */
export const BUTTERFLY_PERCH_WINDOW = { land: 0.62, settled: 0.72, lift: 0.92, aloft: 1 } as const;
/** How far it strays from its flower, and how high above it it flies (world units). */
export const BUTTERFLY_ORBIT_RADIUS: readonly [number, number] = [1.1, 2.4];
export const BUTTERFLY_FLIGHT_HEIGHT: readonly [number, number] = [0.25, 1.4];
/** Wing beats per second aloft. */
export const BUTTERFLY_FLAP_HZ = 6.5 as const satisfies number;

const HEADING_LOOKAHEAD = 0.06;

export interface IButterflySample {
  x: number;
  y: number;
  z: number;
  /** Heading about the vertical: 0 faces +z, π/2 faces +x. */
  yaw: number;
  /** Nose up (positive), radians. */
  pitch: number;
  /** Each wing's angle up from flat, radians (negative: below flat). */
  flap: number;
  /** How settled on its flower, in [0, 1]. */
  perched: number;
}

export function createButterflySample(): IButterflySample {
  return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, flap: 0, perched: 0 };
}

/** One host's flight parameters, hashed from its seed. */
function param(host: IButterflyHost, salt: number): number {
  return atmosphereHash01(host.seed, salt);
}

function between(range: readonly [number, number], t: number): number {
  return range[0] + (range[1] - range[0]) * t;
}

/** How settled on its flower a butterfly is at `time`, in [0, 1]. */
export function butterflyPerchWeight(host: IButterflyHost, time: number): number {
  const period: number = between(BUTTERFLY_CYCLE_SECONDS, param(host, 1));
  const u: number = fract(time / period + param(host, 2));
  const { land, settled, lift, aloft } = BUTTERFLY_PERCH_WINDOW;
  return smoothstep(land, settled, u) * (1 - smoothstep(lift, aloft, u));
}

/** The point on its flight figure at `time` (perching aside), into `out`. */
function writeFlightPoint(host: IButterflyHost, time: number, out: IButterflySample): void {
  const radius: number = between(BUTTERFLY_ORBIT_RADIUS, param(host, 3));
  const w1: number = 0.45 + 0.3 * param(host, 4);
  const w2: number = w1 * (1.27 + 0.25 * param(host, 5));
  const a: number = param(host, 6) * Math.PI * 2;
  const b: number = param(host, 7) * Math.PI * 2;
  const swell: number = 0.65 + 0.35 * Math.sin(time * 0.19 + b);
  out.x = host.x + radius * swell * Math.sin(time * w1 + a) + 0.06 * Math.sin(time * 7.3 + a);
  out.z = host.z + radius * swell * Math.sin(time * w2 + b) + 0.06 * Math.sin(time * 6.1 + b);
  out.y =
    host.y +
    between(BUTTERFLY_FLIGHT_HEIGHT, 0.5 + 0.5 * Math.sin(time * w1 * 0.7 + b)) +
    0.07 * Math.sin(time * 8.7 + a);
}

/** The blended position (flying toward perched) at `time`, into `out`. */
function writePosition(host: IButterflyHost, time: number, out: IButterflySample): void {
  writeFlightPoint(host, time, out);
  const w: number = butterflyPerchWeight(host, time);
  out.x += (host.x - out.x) * w;
  out.y += (host.y - out.y) * w;
  out.z += (host.z - out.z) * w;
  out.perched = w;
}

const AHEAD: IButterflySample = createButterflySample();

export function sampleButterfly(host: IButterflyHost, time: number, out: IButterflySample): IButterflySample {
  writePosition(host, time, out);
  writePosition(host, time + HEADING_LOOKAHEAD, AHEAD);
  const dx: number = AHEAD.x - out.x;
  const dy: number = AHEAD.y - out.y;
  const dz: number = AHEAD.z - out.z;
  const along: number = Math.hypot(dx, dz);
  const perch_yaw: number = param(host, 8) * Math.PI * 2;
  const flight_yaw: number = along > 1e-4 ? Math.atan2(dx, dz) : perch_yaw;
  const w: number = out.perched;
  out.yaw = lerpAngle(flight_yaw, perch_yaw, w);
  out.pitch = (1 - w) * Math.max(-0.5, Math.min(0.6, 0.15 + Math.atan2(dy, Math.max(along, 1e-3)) * 0.6));
  const flutter: number = 0.35 + 0.85 * Math.sin(time * Math.PI * 2 * BUTTERFLY_FLAP_HZ + param(host, 9) * 6.28);
  const resting: number = 1.05 + 0.35 * Math.sin(time * 1.7 + param(host, 10) * 6.28);
  out.flap = flutter + (resting - flutter) * w;
  return out;
}
