// bat-flight.ts
//
// A bat's erratic flight: it darts from one hashed point round its
// colony's spot to the next every half second or so, along a smooth curve
// through them (so it swoops rather than zigzags), with a quick flutter on
// top and its wings a blur — and never a glide. A pure function of the
// bat, its colony and the world's clock, so every client sees the same bat
// dart the same way; nothing is carried between frames.

import { atmosphereHash01 } from "../../atmosphere/atmosphere-hash";

export interface IBatOffset {
  /** Where the bat is from its colony's spot (dy from the colony's height). */
  dx: number;
  dy: number;
  dz: number;
  /** Its velocity, world units per second. */
  vx: number;
  vy: number;
  vz: number;
}

export function createBatOffset(): IBatOffset {
  return { dx: 0, dy: 0, dz: 0, vx: 0, vy: 0, vz: 0 };
}

/** How long a bat takes to dart from one point to the next, inclusive range of seconds (hashed per bat). */
export const BAT_DART_SECONDS = [0.45, 0.9] as const satisfies readonly [number, number];
/** How far a bat rises and falls about its colony's height. */
export const BAT_HEIGHT_SWING = 1.2 as const satisfies number;

function point(seed: number, bat: number, k: number, radius: number, axis: 0 | 1 | 2): number {
  if (axis === 1) {
    return (atmosphereHash01(seed, bat, k, 3) - 0.5) * 2 * BAT_HEIGHT_SWING;
  }
  const angle: number = atmosphereHash01(seed, bat, k, 1) * Math.PI * 2;
  const reach: number = radius * Math.sqrt(atmosphereHash01(seed, bat, k, 2));
  return (axis === 0 ? Math.cos(angle) : Math.sin(angle)) * reach;
}

/** The Catmull-Rom curve through p1 → p2 at s, and its slope. */
function catmullRom(p0: number, p1: number, p2: number, p3: number, s: number): number {
  return 0.5 * (2 * p1 + (p2 - p0) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (3 * p1 - p0 - 3 * p2 + p3) * s * s * s);
}

function catmullRomSlope(p0: number, p1: number, p2: number, p3: number, s: number): number {
  return 0.5 * ((p2 - p0) + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * s + 3 * (3 * p1 - p0 - 3 * p2 + p3) * s * s);
}

/** How long this bat takes per dart. */
export function batDartSeconds(seed: number, bat: number): number {
  const [min, max] = BAT_DART_SECONDS;
  return min + (max - min) * atmosphereHash01(seed, bat, 0, 4);
}

/** Bat `bat` of a colony at a moment, flying within `radius` of its spot; into `out`. */
export function batOffset(seed: number, bat: number, time_s: number, radius: number, out: IBatOffset): IBatOffset {
  const dart: number = batDartSeconds(seed, bat);
  const u: number = time_s / dart + atmosphereHash01(seed, bat, 0, 5);
  const k: number = Math.floor(u);
  const s: number = u - k;
  const flutter: number = 0.12 * Math.sin(time_s * 21 + bat * 2.3);
  for (let axis = 0 as 0 | 1 | 2; axis <= 2; axis = (axis + 1) as 0 | 1 | 2) {
    const p0: number = point(seed, bat, k - 1, radius, axis);
    const p1: number = point(seed, bat, k, radius, axis);
    const p2: number = point(seed, bat, k + 1, radius, axis);
    const p3: number = point(seed, bat, k + 2, radius, axis);
    const at: number = catmullRom(p0, p1, p2, p3, s);
    const slope: number = catmullRomSlope(p0, p1, p2, p3, s) / dart;
    if (axis === 0) {
      out.dx = at;
      out.vx = slope;
    } else if (axis === 1) {
      out.dy = at + flutter;
      out.vy = slope;
    } else {
      out.dz = at;
      out.vz = slope;
    }
  }
  return out;
}
