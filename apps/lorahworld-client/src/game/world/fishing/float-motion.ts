// float-motion.ts
//
// Where a fishing line's float is drawn, moment by moment: flying out from
// the rod's tip in an arc to where it lands, then riding the water with a
// gentle bob, and jerked under while a fish bites. Pure: the renderer hands
// in the line as the server told it and the times this client heard it.

import type { FishingLineSnapshot } from "@lorahworld/common/Fishing";

/** The least a cast's arc rises over the straight line to its landing. */
export const FLOAT_CAST_ARC_MIN_HEIGHT = 1.2 as const satisfies number;

/** A cast's arc rises this much per block it flies. */
export const FLOAT_CAST_ARC_HEIGHT_PER_BLOCK = 0.18 as const satisfies number;

/** How far the floating float bobs up and down, and how often. */
export const FLOAT_BOB_AMPLITUDE = 0.025 as const satisfies number;
export const FLOAT_BOB_HZ = 0.7 as const satisfies number;

/** How far under the surface a biting fish pulls the float, and how it jerks. */
export const FLOAT_BITE_DIP = 0.16 as const satisfies number;
export const FLOAT_BITE_JERK = 0.05 as const satisfies number;
export const FLOAT_BITE_JERK_HZ = 7 as const satisfies number;

export type FloatPhase = "flying" | "floating" | "biting";

export interface IFloatTiming {
  line: Pick<FishingLineSnapshot, "cast_from" | "float_position" | "biting">;
  /** When the cast was heard (performance.now()). */
  cast_at_ms: number;
  flight_seconds: number;
  bite_at_ms: number | null;
}

/** Write the float's position at `now_ms` into `out`; returns what it is doing. */
export function fishingFloatPose(
  timing: IFloatTiming,
  now_ms: number,
  out: [number, number, number],
): FloatPhase {
  const [fx, fy, fz] = timing.line.cast_from;
  const [tx, ty, tz] = timing.line.float_position;
  const flown: number =
    timing.flight_seconds > 0 ? (now_ms - timing.cast_at_ms) / 1000 / timing.flight_seconds : 1;
  if (flown < 1) {
    const t: number = Math.max(0, flown);
    const distance: number = Math.hypot(tx - fx, tz - fz);
    const arc: number = Math.max(FLOAT_CAST_ARC_MIN_HEIGHT, distance * FLOAT_CAST_ARC_HEIGHT_PER_BLOCK);
    out[0] = fx + (tx - fx) * t;
    out[1] = fy + (ty - fy) * t + arc * 4 * t * (1 - t);
    out[2] = fz + (tz - fz) * t;
    return "flying";
  }
  out[0] = tx;
  out[2] = tz;
  if (timing.line.biting && timing.bite_at_ms !== null) {
    const seconds: number = Math.max(0, now_ms - timing.bite_at_ms) / 1000;
    out[1] = ty - FLOAT_BITE_DIP + FLOAT_BITE_JERK * Math.sin(2 * Math.PI * FLOAT_BITE_JERK_HZ * seconds);
    return "biting";
  }
  const landed_at_ms: number = timing.cast_at_ms + timing.flight_seconds * 1000;
  const seconds: number = Math.max(0, now_ms - landed_at_ms) / 1000;
  out[1] = ty + FLOAT_BOB_AMPLITUDE * Math.sin(2 * Math.PI * FLOAT_BOB_HZ * seconds);
  return "floating";
}

/** How far the line sags below straight between the rod's tip and the float. */
export function fishingLineSag(phase: FloatPhase, horizontal_distance: number): number {
  if (phase === "biting") {
    return 0.02; // drawn taut
  }
  if (phase === "flying") {
    return 0.08;
  }
  return Math.min(1, Math.max(0.1, horizontal_distance * 0.06));
}

/**
 * The line as `segments` straight pieces from `from` to `to`, sagging
 * `sag` under straight at its middle (a quadratic curve), written into
 * `out` as (segments + 1) points of x, y, z. It never hangs lower than its
 * lower end — the float, on the water — so slack lies along the surface
 * rather than dipping under it and hooking back up.
 */
export function writeFishingLinePoints(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  sag: number,
  segments: number,
  out: Float32Array,
): void {
  const cx: number = (from[0] + to[0]) / 2;
  const cy: number = (from[1] + to[1]) / 2 - 2 * sag;
  const cz: number = (from[2] + to[2]) / 2;
  const lowest: number = Math.min(from[1], to[1]);
  for (let i = 0; i <= segments; i++) {
    const t: number = i / segments;
    const a: number = (1 - t) * (1 - t);
    const b: number = 2 * (1 - t) * t;
    const c: number = t * t;
    out[i * 3] = a * from[0] + b * cx + c * to[0];
    out[i * 3 + 1] = Math.max(lowest, a * from[1] + b * cy + c * to[1]);
    out[i * 3 + 2] = a * from[2] + b * cz + c * to[2];
  }
}
