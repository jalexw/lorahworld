// perched-stance.ts
//
// What a bird that has come down does: it hops from spot to spot round its
// home (a quick little arc, wings flicking), and between hops stands,
// turns this way and that, and pecks at the ground. Every hop, spot, turn
// and peck is hashed from the group's seed, the bird and the hop's number
// on the world's clock — a pure function of time, so every client sees the
// same bird hop to the same spot, and nothing is carried between frames.

import { atmosphereHash01 } from "../../atmosphere/atmosphere-hash";
import { smoothstep } from "../bird-math";

/** How long a hop takes, and how high it arcs. */
export const HOP_SECONDS = 0.22 as const satisfies number;
export const HOP_HEIGHT = 0.14 as const satisfies number;
/** How long a bird stands between hops, inclusive range of seconds (hashed per bird). */
export const HOP_PERIOD_SECONDS = [1.3, 3.7] as const satisfies readonly [number, number];
/** How long one peck takes, and how far the bird tips to it. */
export const PECK_SECONDS = 0.18 as const satisfies number;
export const PECK_PITCH = 0.75 as const satisfies number;
/** When in its stand (as shares of it) a pecking bird pecks. */
const PECK_TIMES: readonly number[] = [0.25, 0.4, 0.7];

export interface IPerchedStance {
  /** Where it stands, from its group's spot. */
  dx: number;
  dz: number;
  /** How high it is off its footing (mid-hop). */
  lift: number;
  yaw: number;
  /** Tipped forward to peck (negative). */
  pitch: number;
  /** How far its wings are flicked open (mid-hop), in [0, 1]. */
  wing: number;
  /** The number of the hop it is on (it stands on that hop's spot once it lands). */
  hop: number;
}

export function createPerchedStance(): IPerchedStance {
  return { dx: 0, dz: 0, lift: 0, yaw: 0, pitch: 0, wing: 0, hop: 0 };
}

function spotX(seed: number, bird: number, hop: number, radius: number): number {
  return Math.cos(atmosphereHash01(seed, bird, hop, 3) * Math.PI * 2) * radius * Math.sqrt(atmosphereHash01(seed, bird, hop, 4));
}

function spotZ(seed: number, bird: number, hop: number, radius: number): number {
  return Math.sin(atmosphereHash01(seed, bird, hop, 3) * Math.PI * 2) * radius * Math.sqrt(atmosphereHash01(seed, bird, hop, 4));
}

/** How long a bird stands between hops (its own rhythm). */
export function hopPeriod(seed: number, bird: number): number {
  const [min, max] = HOP_PERIOD_SECONDS;
  return min + (max - min) * atmosphereHash01(seed, bird, 0, 1);
}

/**
 * Where bird `bird` of a group stands and how, at a moment of the world's
 * clock, hopping within `radius` of the group's spot; written into `out`.
 */
export function perchedBirdStance(
  seed: number,
  bird: number,
  time_s: number,
  radius: number,
  out: IPerchedStance,
): IPerchedStance {
  const period: number = hopPeriod(seed, bird);
  const u: number = (time_s + period * atmosphereHash01(seed, bird, 0, 2)) / period;
  const hop: number = Math.floor(u);
  const local: number = (u - hop) * period;
  const from_x: number = spotX(seed, bird, hop - 1, radius);
  const from_z: number = spotZ(seed, bird, hop - 1, radius);
  const to_x: number = spotX(seed, bird, hop, radius);
  const to_z: number = spotZ(seed, bird, hop, radius);
  const hop_dx: number = to_x - from_x;
  const hop_dz: number = to_z - from_z;
  const hop_yaw: number =
    Math.hypot(hop_dx, hop_dz) > 1e-4 ? Math.atan2(hop_dx, hop_dz) : atmosphereHash01(seed, bird, hop, 5) * Math.PI * 2;
  out.hop = hop;
  if (local < HOP_SECONDS) {
    const s: number = local / HOP_SECONDS;
    out.dx = from_x + hop_dx * s;
    out.dz = from_z + hop_dz * s;
    out.lift = 4 * HOP_HEIGHT * s * (1 - s);
    out.yaw = hop_yaw;
    out.pitch = 0;
    out.wing = Math.sin(Math.PI * s);
    return out;
  }
  out.dx = to_x;
  out.dz = to_z;
  out.lift = 0;
  out.wing = 0;
  // Standing: a turn to look about, part-way through
  const stand: number = (local - HOP_SECONDS) / (period - HOP_SECONDS);
  const turn: number = (atmosphereHash01(seed, bird, hop, 6) - 0.5) * 2.5;
  out.yaw = hop_yaw + turn * smoothstep(0.4, 0.55, stand);
  // ...and, more often than not, a couple of pecks
  out.pitch = 0;
  if (atmosphereHash01(seed, bird, hop, 7) < 0.65) {
    for (const at of PECK_TIMES) {
      const start: number = HOP_SECONDS + at * (period - HOP_SECONDS);
      if (local >= start && local < start + PECK_SECONDS) {
        out.pitch = -PECK_PITCH * Math.sin((Math.PI * (local - start)) / PECK_SECONDS);
      }
    }
  }
  return out;
}
