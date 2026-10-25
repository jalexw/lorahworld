// cloud-drift.ts
//
// How far the clouds have drifted, read off the world's clock so every
// client in a world sees the same clouds in the same places. They ride the
// world's prevailing wind: its heading wanders slowly round a direction of
// the world's own (`wind.ts`'s base heading), and the drift is that wander
// integrated — the first-order (small-angle) integral, which has a closed
// form, so the clouds turn roughly with the wind without anyone having to
// replay the world's history. They drift at one steady pace whatever the
// weather: the weather's wind strength changes when the server says so, and
// a client joining later could not know how long each spell blew.
//
// The wander's terms mirror `getWindHeading` in `wind.ts`
// (`cloud-drift.test.ts` checks the clouds keep heading with the wind).

/** How fast the clouds drift, in world units per second. */
export const CLOUD_DRIFT_SPEED = 1.4 as const satisfies number;

/** The terms of the wind's slow wander: amplitude (radians), period (s), phase. */
const WIND_WANDER_TERMS: readonly { amplitude: number; period: number; phase: number }[] = [
  { amplitude: 0.9, period: 173, phase: 0 },
  { amplitude: 0.4, period: 61, phase: 1.3 },
  { amplitude: 0.15, period: 23, phase: 4.1 },
];

/** The heading the world's wind wanders round, in radians (as `wind.ts`). */
export function getPrevailingWindHeading(seed: number = 0): number {
  return ((seed % 6283) / 1000) || 0.7;
}

export interface ICloudDrift {
  /** How far the clouds have moved along world +x and +z since the epoch. */
  x: number;
  z: number;
}

/**
 * The clouds' drift at a time on the world's clock, written into `out` when
 * given (the frame loop reuses one object). Not wrapped: see
 * `wrapToCloudField` before handing it to a shader.
 */
export function getCloudDrift(
  world_time_ms: number,
  seed: number = 0,
  out: ICloudDrift = { x: 0, z: 0 },
): ICloudDrift {
  const t: number = Number.isFinite(world_time_ms) ? world_time_ms / 1000 : 0;
  const base: number = getPrevailingWindHeading(seed);
  // ∫ wander dt, each sine term integrating to a cosine
  let sideways: number = 0;
  for (const { amplitude, period, phase } of WIND_WANDER_TERMS) {
    sideways -= amplitude * period * Math.cos(t / period + phase);
  }
  const ahead: number = t;
  const cos: number = Math.cos(base);
  const sin: number = Math.sin(base);
  out.x = CLOUD_DRIFT_SPEED * (ahead * cos - sideways * sin);
  out.z = CLOUD_DRIFT_SPEED * (ahead * sin + sideways * cos);
  return out;
}
