// lightning-bolt.ts
//
// The shape of Judradjim's bolt: a jagged line from high in the sky down to
// the struck point, its kinks wildest in the middle and pulled in at either
// end so it leaves a point in the sky and lands exactly where the spell
// struck, with a few shorter forks splitting off it — and the flicker of
// its flash. Pure: a seeded generator in, points out.

export type TBoltPoint = [number, number, number];

export interface ILightningBoltShape {
  /** From the sky (first) to the struck point at the origin (last). */
  readonly trunk: readonly TBoltPoint[];
  /** Shorter jagged forks, each starting on the trunk. */
  readonly forks: readonly (readonly TBoltPoint[])[];
}

export interface ILightningBoltOptions {
  /** How far above the struck point the bolt starts. */
  readonly height: number;
  /** How many straight pieces the trunk is made of. */
  readonly segments: number;
  /** How far a kink may stray sideways at the middle of the bolt. */
  readonly jitter: number;
  readonly fork_count: number;
}

export const DEFAULT_LIGHTNING_BOLT: ILightningBoltOptions = {
  height: 26,
  segments: 12,
  jitter: 1.4,
  fork_count: 3,
};

/** A kink's reach along the bolt: 0 at its ends, 1 at its middle. */
function kinkReach(fraction: number): number {
  return Math.sin(fraction * Math.PI);
}

/** A bolt from `options.height` above the origin down to it. */
export function buildLightningBolt(
  random: () => number,
  options: ILightningBoltOptions = DEFAULT_LIGHTNING_BOLT,
): ILightningBoltShape {
  const segments: number = Math.max(1, Math.floor(options.segments));
  const trunk: TBoltPoint[] = [];
  for (let index = 0; index <= segments; index++) {
    const fraction: number = index / segments;
    const reach: number = kinkReach(fraction) * options.jitter;
    trunk.push([
      (random() * 2 - 1) * reach,
      options.height * (1 - fraction),
      (random() * 2 - 1) * reach,
    ]);
  }
  // Land exactly on the struck point
  trunk[segments] = [0, 0, 0];

  const forks: TBoltPoint[][] = [];
  for (let fork = 0; fork < options.fork_count; fork++) {
    // Forks split off the upper two thirds and reach a third of the way down
    const startIndex: number = 1 + Math.floor(random() * Math.max(1, Math.floor((segments * 2) / 3)));
    const start: TBoltPoint = trunk[Math.min(startIndex, segments - 1)]!;
    const angle: number = random() * Math.PI * 2;
    const steps: number = 3;
    const drop: number = options.height / segments;
    const points: TBoltPoint[] = [[...start]];
    for (let step = 1; step <= steps; step++) {
      const previous: TBoltPoint = points[step - 1]!;
      points.push([
        previous[0] + Math.cos(angle) * options.jitter * (0.6 + random() * 0.6),
        previous[1] - drop * (0.8 + random() * 0.6),
        previous[2] + Math.sin(angle) * options.jitter * (0.6 + random() * 0.6),
      ]);
    }
    forks.push(points);
  }
  return { trunk, forks };
}

/**
 * How bright the bolt is `elapsed_ms` after it struck, 0..1: a blinding
 * first stroke, a flicker almost out, a second stroke down the same path,
 * then the afterglow dying over the rest of `duration_ms`.
 */
export function lightningFlash(elapsed_ms: number, duration_ms: number): number {
  if (elapsed_ms < 0 || elapsed_ms >= duration_ms) return 0;
  if (elapsed_ms < 110) return 1;
  if (elapsed_ms < 170) return 0.15;
  if (elapsed_ms < 300) return 1;
  const fadeSpan: number = Math.max(1, duration_ms - 300);
  return Math.max(0, 0.6 * (1 - (elapsed_ms - 300) / fadeSpan));
}
