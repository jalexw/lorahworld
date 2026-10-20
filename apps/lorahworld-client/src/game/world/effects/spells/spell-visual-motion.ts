// spell-visual-motion.ts
//
// How the moving pieces of the great strikes move, as pure functions of
// their progress: a flame tongue licking up and dying down, a rock hopping
// as an earthquake's wave passes under it, a snowflake falling out of a
// blizzard's cloud, an ice spike bursting up as a frost nova's ring sweeps
// past it.

import { loopPhase } from "../shared/effect-timeline";

/**
 * A flame tongue's height as a fraction of its tallest, at `progress`
 * through the eruption: shooting up after its own `delay` (a fraction of
 * the eruption), roaring, then dying down by the end.
 */
export function flameTongueHeight(progress: number, delay: number): number {
  const p: number = Math.min(1, Math.max(0, progress));
  if (p <= delay) return 0;
  const life: number = (p - delay) / Math.max(1e-6, 1 - delay);
  const rise: number = Math.min(1, life / 0.18);
  const fall: number = life > 0.6 ? Math.max(0, 1 - (life - 0.6) / 0.4) : 1;
  return rise * fall;
}

/**
 * How high a rock hops (a fraction of its leap) as a wave sweeping out to
 * `wave_reach` (0..1 of the radius) passes the rock at `rock_reach`: thrown
 * up as the wavefront reaches it, falling back over `hop_span` of the wave.
 */
export function rockHopHeight(wave_reach: number, rock_reach: number, hop_span: number = 0.35): number {
  const since: number = wave_reach - rock_reach;
  if (since <= 0 || since >= hop_span) return 0;
  const t: number = since / hop_span;
  // A thrown arc: 4t(1 - t) peaks at 1 halfway
  return 4 * t * (1 - t);
}

/** How far past a spike the frost nova's ring sweeps while the spike bursts up. */
export const ICE_SPIKE_GROW_SPAN = 0.15;

/**
 * How far a frost nova's spike has burst up (0..1) as the ring sweeping
 * out to `ring_reach` passes `spike_reach` (both fractions of the radius;
 * the ring sweeps on past 1 so the outermost spikes grow too), sinking back
 * over the last `sink_from`..1 of the nova's progress.
 */
export function iceSpikeGrowth(
  ring_reach: number,
  spike_reach: number,
  progress: number,
  sink_from: number = 0.7,
): number {
  const grown: number = Math.min(1, Math.max(0, (ring_reach - spike_reach) / ICE_SPIKE_GROW_SPAN));
  const sink: number =
    progress > sink_from ? Math.max(0, 1 - (progress - sink_from) / (1 - sink_from)) : 1;
  return grown * sink;
}

export interface IFallingFlake {
  /** Offset from the spot under the cloud. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** How much of its fall is done, 0..1 (it melts away at the bottom). */
  readonly fall: number;
}

/**
 * Where a blizzard's flake `seed` (a fraction from its own dice) is at
 * `t_seconds`: falling on a loop from `height` to the ground over its own
 * period, drifting round its column `x, z` within the storm's `radius` as
 * the wind takes it.
 */
export function sampleFallingFlake(
  column_x: number,
  column_z: number,
  seed: number,
  t_seconds: number,
  height: number,
): IFallingFlake {
  const period: number = 0.75 + seed * 0.5;
  const fall: number = loopPhase(t_seconds, period, seed);
  const sway: number = t_seconds * 3 + seed * Math.PI * 2;
  return {
    x: column_x + Math.cos(sway) * 0.35,
    y: height * (1 - fall),
    z: column_z + Math.sin(sway) * 0.35,
    fall,
  };
}
