// chain-bolt.ts
//
// The shape of Chain Lightning's bolt: a jagged line through every point
// it went, in order — from the caster's hand to the first foe, then one
// leap per foe after — each leap kinked sideways (wildest in its middle,
// pulled in at its ends so it meets every foe squarely), and when each
// leap shows: one after another, so the bolt is seen racing from foe to
// foe. Pure: a seeded generator and the path in, points out.

import { lightningFlash, type TBoltPoint } from "./lightning-bolt";

export interface IChainBoltLeap {
  /** From the point it leapt from (first) to the one it struck (last). */
  readonly points: readonly TBoltPoint[];
  /** Which leap it is (0: from the caster's hand to the first foe). */
  readonly index: number;
}

/** About how long each straight piece of a leap is. */
export const CHAIN_BOLT_SEGMENT_LENGTH = 1.1 as const satisfies number;
/** How far a kink may stray sideways at the middle of a long leap. */
export const CHAIN_BOLT_JITTER = 0.4 as const satisfies number;
/** How long after the leap before it each leap strikes. */
export const CHAIN_BOLT_LEAP_DELAY_MS = 70 as const satisfies number;

/** A jagged leap from every point of `path` to the next. */
export function buildChainBolt(
  random: () => number,
  path: readonly (readonly [number, number, number])[],
): IChainBoltLeap[] {
  const leaps: IChainBoltLeap[] = [];
  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1]!;
    const to = path[index]!;
    const length: number = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const segments: number = Math.max(2, Math.ceil(length / CHAIN_BOLT_SEGMENT_LENGTH));
    // A short leap kinks less, so it still reads as a line
    const jitter: number = CHAIN_BOLT_JITTER * Math.min(1, length / 3);
    const points: TBoltPoint[] = [];
    for (let step = 0; step <= segments; step++) {
      const fraction: number = step / segments;
      const reach: number = Math.sin(fraction * Math.PI) * jitter;
      points.push([
        from[0] + (to[0] - from[0]) * fraction + (random() * 2 - 1) * reach,
        from[1] + (to[1] - from[1]) * fraction + (random() * 2 - 1) * reach,
        from[2] + (to[2] - from[2]) * fraction + (random() * 2 - 1) * reach,
      ]);
    }
    // Leave and land exactly on the points it joins
    points[0] = [from[0], from[1], from[2]];
    points[segments] = [to[0], to[1], to[2]];
    leaps.push({ points, index: index - 1 });
  }
  return leaps;
}

/**
 * How bright leap `index` is `elapsed_ms` into the effect, 0..1: dark until
 * its turn comes ({@link CHAIN_BOLT_LEAP_DELAY_MS} after the leap before),
 * then the lightning's own flicker over what is left of `duration_ms`.
 */
export function chainLeapFlash(index: number, elapsed_ms: number, duration_ms: number): number {
  const start: number = index * CHAIN_BOLT_LEAP_DELAY_MS;
  return lightningFlash(elapsed_ms - start, Math.max(1, duration_ms - start));
}
