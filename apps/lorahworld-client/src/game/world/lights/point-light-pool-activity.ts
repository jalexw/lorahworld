// point-light-pool-activity.ts
//
// How many of the point light pool's lights are in the scene. Every light
// in the scene costs every lit pixel its share of shading whether or not it
// is lit, so the pool only puts in as many as the glowing things near the
// viewer need, rounded up to one of a few fixed sizes — none in most of the
// open world, one for a lone campfire or a staff in hand, all of them at a
// wizard totem. The shader warm-up compiles every size, so a switch never
// compiles; it does make three.js re-pick every lit material's shader, so
// the pool grows at once but shrinks only after a quiet spell.

import { POINT_LIGHT_POOL_SIZE } from "./point-light-pool";

/** The light counts the pool may take, smallest first; the last is all of it. */
export const POINT_LIGHT_POOL_SIZES = [0, 1, POINT_LIGHT_POOL_SIZE] as const satisfies readonly number[];

/** Seconds that fewer lights must have sufficed before the pool shrinks. */
export const POINT_LIGHT_POOL_IDLE_SECONDS = 10 as const satisfies number;

export interface IPointLightPoolActivity {
  /** How many of the pool's lights are in the scene. */
  size: number;
  /** How many of those may be lent out (fewer while shrinking). */
  usable: number;
  /** How long a smaller size has sufficed. */
  quiet_seconds: number;
}

export function createPointLightPoolActivity(): IPointLightPoolActivity {
  return { size: 0, usable: 0, quiet_seconds: 0 };
}

/** The smallest pool size that lights `demand` sources (the largest if none). */
export function pointLightPoolSizeFor(
  demand: number,
  sizes: readonly number[] = POINT_LIGHT_POOL_SIZES,
): number {
  for (const size of sizes) {
    if (size >= demand) {
      return size;
    }
  }
  return sizes[sizes.length - 1] ?? 0;
}

/**
 * Advance the pool's size by one frame, in place. `demand` is how many
 * sources want a light this frame; `litExtent` how many leading lights are
 * needed to cover every light still lent out (fading or not). Growing is
 * immediate. Shrinking waits out the quiet spell, then stops lending the
 * lights beyond the smaller size and takes them out once they are dark.
 */
export function stepPointLightPoolActivity(
  activity: IPointLightPoolActivity,
  demand: number,
  litExtent: number,
  deltaSeconds: number,
  idleSeconds: number = POINT_LIGHT_POOL_IDLE_SECONDS,
  sizes: readonly number[] = POINT_LIGHT_POOL_SIZES,
): void {
  const wanted: number = pointLightPoolSizeFor(demand, sizes);
  if (wanted >= activity.size) {
    activity.size = wanted;
    activity.usable = wanted;
    activity.quiet_seconds = 0;
    return;
  }
  activity.quiet_seconds += Math.max(0, deltaSeconds);
  if (activity.quiet_seconds < idleSeconds) {
    activity.usable = Math.max(activity.usable, wanted);
    return;
  }
  activity.usable = wanted;
  if (litExtent <= wanted) {
    activity.size = wanted;
    activity.quiet_seconds = 0;
  }
}
