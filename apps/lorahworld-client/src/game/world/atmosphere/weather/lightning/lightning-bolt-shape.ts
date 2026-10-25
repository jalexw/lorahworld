// lightning-bolt-shape.ts
//
// The jagged shape of one lightning bolt, rolled from the strike's
// `shape_seed` so every client draws the same bolt: a main channel from the
// cloud base down to the ground, kinked by midpoint displacement (each
// stretch split at a point pushed sideways by up to a share of its length,
// again and again), with a few forks branching off its upper part, thinner,
// dimmer and fading toward their tips. Laid out flat, in a vertical plane
// (x across, y up, the top at (0, height)) — the renderer turns it to face
// the viewer. Pure.

import { seededStream } from "../../atmosphere-hash";

export interface ILightningBoltSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Width relative to the main channel's. */
  width: number;
  /** Brightness relative to the main channel's, in (0, 1]. */
  weight: number;
}

/** Times the main channel is halved (2^this segments), and each fork. */
const TRUNK_SUBDIVISIONS = 5 as const satisfies number;
const FORK_SUBDIVISIONS = 3 as const satisfies number;
/** The most forks a bolt throws. */
export const MAX_LIGHTNING_FORKS = 4 as const satisfies number;

/** The most segments a bolt is made of. */
export const MAX_LIGHTNING_BOLT_SEGMENTS: number =
  2 ** TRUNK_SUBDIVISIONS + MAX_LIGHTNING_FORKS * 2 ** FORK_SUBDIVISIONS;

interface IPoint {
  x: number;
  y: number;
}

/** Split a polyline from a to b `depth` times, kinking each midpoint sideways. */
function displacedPolyline(
  a: IPoint,
  b: IPoint,
  depth: number,
  roughness: number,
  next: () => number,
): IPoint[] {
  let points: IPoint[] = [a, b];
  for (let level = 0; level < depth; level++) {
    const split: IPoint[] = [points[0]!];
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1]!;
      const q = points[i]!;
      const length: number = Math.hypot(q.x - p.x, q.y - p.y);
      split.push(
        {
          x: (p.x + q.x) / 2 + (next() - 0.5) * length * roughness,
          y: (p.y + q.y) / 2 + (next() - 0.5) * length * roughness * 0.2,
        },
        q,
      );
    }
    points = split;
  }
  return points;
}

/** A bolt `height` tall, shaped by `shape_seed`. */
export function buildLightningBoltShape(shape_seed: number, height: number): ILightningBoltSegment[] {
  const next = seededStream(shape_seed);
  const segments: ILightningBoltSegment[] = [];
  const top: IPoint = { x: 0, y: height };
  const bottom: IPoint = { x: (next() - 0.5) * height * 0.35, y: 0 };
  const trunk: IPoint[] = displacedPolyline(top, bottom, TRUNK_SUBDIVISIONS, 0.55, next);
  for (let i = 1; i < trunk.length; i++) {
    const p = trunk[i - 1]!;
    const q = trunk[i]!;
    segments.push({ x0: p.x, y0: p.y, x1: q.x, y1: q.y, width: 1, weight: 1 });
  }

  const forks: number = 1 + Math.floor(next() * MAX_LIGHTNING_FORKS);
  for (let f = 0; f < forks; f++) {
    // From somewhere on the upper part of the channel, down and away
    const start = trunk[Math.floor((0.12 + next() * 0.55) * (trunk.length - 1))]!;
    const side: number = next() < 0.5 ? -1 : 1;
    const length: number = height * (0.16 + next() * 0.24);
    const end: IPoint = {
      x: start.x + side * length * (0.45 + next() * 0.5),
      y: Math.max(0, start.y - length),
    };
    const fork: IPoint[] = displacedPolyline(start, end, FORK_SUBDIVISIONS, 0.6, next);
    for (let i = 1; i < fork.length; i++) {
      const p = fork[i - 1]!;
      const q = fork[i]!;
      const along: number = (i - 0.5) / (fork.length - 1);
      segments.push({
        x0: p.x,
        y0: p.y,
        x1: q.x,
        y1: q.y,
        width: 0.6 * (1 - 0.5 * along),
        weight: 0.7 * (1 - 0.7 * along),
      });
    }
  }
  return segments;
}
