// particle-placement.ts
//
// Where across an effect each particle of a burst is born — its point, a
// sphere or a disc round it, its ring's edge, along a path it took, inside
// a cone it filled (a path's particles scattered round it by the reach) —
// and which way it sets off: bursting out, rising,
// falling, sweeping outward or drawn inward, swirling round, streaming
// along the heading, or hanging still. Pure geometry, given the dice.

import type { IParticleEmitContext, TParticleMotion, TParticleShape } from "./particle-bursts";

type TVector3 = readonly [number, number, number];

/** A random unit vector, evenly over the sphere. */
function randomDirection(random: () => number, out: [number, number, number]): void {
  const y: number = random() * 2 - 1;
  const angle: number = random() * Math.PI * 2;
  const across: number = Math.sqrt(1 - y * y);
  out[0] = Math.cos(angle) * across;
  out[1] = y;
  out[2] = Math.sin(angle) * across;
}

/** A point along a polyline, `t` of the way from its first point to its last (by segment). */
function pointAlongPath(path: readonly TVector3[], t: number, out: [number, number, number]): TVector3 {
  if (path.length === 1) {
    out[0] = path[0]![0];
    out[1] = path[0]![1];
    out[2] = path[0]![2];
    return [0, 0, 0];
  }
  const scaled: number = Math.min(0.9999, Math.max(0, t)) * (path.length - 1);
  const index: number = Math.floor(scaled);
  const a: TVector3 = path[index]!;
  const b: TVector3 = path[index + 1]!;
  const f: number = scaled - index;
  out[0] = a[0] + (b[0] - a[0]) * f;
  out[1] = a[1] + (b[1] - a[1]) * f;
  out[2] = a[2] + (b[2] - a[2]) * f;
  const length: number = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
  return [(b[0] - a[0]) / length, (b[1] - a[1]) / length, (b[2] - a[2]) / length];
}

/** Two unit vectors at right angles to `axis` (and to each other). */
function perpendiculars(axis: TVector3): [TVector3, TVector3] {
  const helper: TVector3 = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u: [number, number, number] = [
    axis[1] * helper[2] - axis[2] * helper[1],
    axis[2] * helper[0] - axis[0] * helper[2],
    axis[0] * helper[1] - axis[1] * helper[0],
  ];
  const ul: number = Math.hypot(u[0], u[1], u[2]) || 1;
  u[0] /= ul;
  u[1] /= ul;
  u[2] /= ul;
  const v: TVector3 = [
    axis[1] * u[2] - axis[2] * u[1],
    axis[2] * u[0] - axis[0] * u[2],
    axis[0] * u[1] - axis[1] * u[0],
  ];
  return [u, v];
}

const jitter: [number, number, number] = [0, 0, 0];

/**
 * Place a particle of a burst of `shape` reaching `reach` across the effect
 * in `context` into `p`; returns the heading along it there (the path's
 * own direction for a path, the effect's heading otherwise).
 */
export function placeBurstParticle(
  shape: TParticleShape,
  reach: number,
  context: IParticleEmitContext,
  p: [number, number, number],
): TVector3 {
  const { origin, random } = context;
  const heading: TVector3 = context.direction ?? [0, 1, 0];
  let along: TVector3 = heading;
  switch (shape) {
    case "point":
      p[0] = origin[0];
      p[1] = origin[1];
      p[2] = origin[2];
      break;
    case "sphere": {
      randomDirection(random, jitter);
      const distance: number = reach * Math.cbrt(random());
      p[0] = origin[0] + jitter[0] * distance;
      p[1] = origin[1] + jitter[1] * distance;
      p[2] = origin[2] + jitter[2] * distance;
      break;
    }
    case "disc":
    case "ring": {
      const angle: number = random() * Math.PI * 2;
      const distance: number = shape === "ring" ? reach * (0.92 + random() * 0.16) : reach * Math.sqrt(random());
      p[0] = origin[0] + Math.cos(angle) * distance;
      p[1] = origin[1];
      p[2] = origin[2] + Math.sin(angle) * distance;
      break;
    }
    case "path": {
      along = context.path && context.path.length > 0 ? pointAlongPath(context.path, random(), p) : heading;
      if (!context.path || context.path.length === 0) {
        p[0] = origin[0];
        p[1] = origin[1];
        p[2] = origin[2];
      }
      // Scattered round the path by the reach (a trail's width)
      if (reach > 0) {
        randomDirection(random, jitter);
        const distance: number = reach * Math.cbrt(random());
        p[0] += jitter[0] * distance;
        p[1] += jitter[1] * distance;
        p[2] += jitter[2] * distance;
      }
      break;
    }
    case "cone": {
      const t: number = Math.sqrt(random());
      const distance: number = reach * t;
      const spread: number = Math.tan(context.half_angle ?? 0.4) * distance * Math.sqrt(random());
      const angle: number = random() * Math.PI * 2;
      const [u, v] = perpendiculars(heading);
      const cu: number = Math.cos(angle) * spread;
      const cv: number = Math.sin(angle) * spread;
      p[0] = origin[0] + heading[0] * distance + u[0] * cu + v[0] * cv;
      p[1] = origin[1] + heading[1] * distance + u[1] * cu + v[1] * cv;
      p[2] = origin[2] + heading[2] * distance + u[2] * cu + v[2] * cv;
      break;
    }
  }
  return along;
}

/**
 * The unit-ish direction a particle born at `p` sets off in, for `motion`
 * round the effect's origin (`along` the heading where it was born), into `d`.
 */
export function aimBurstParticle(
  motion: TParticleMotion,
  p: TVector3,
  along: TVector3,
  context: IParticleEmitContext,
  d: [number, number, number],
): void {
  const { origin, random } = context;
  switch (motion) {
    case "burst":
      randomDirection(random, d);
      break;
    case "rise":
      d[0] = (random() - 0.5) * 0.5;
      d[1] = 1;
      d[2] = (random() - 0.5) * 0.5;
      break;
    case "fall":
      d[0] = (random() - 0.5) * 0.3;
      d[1] = -1;
      d[2] = (random() - 0.5) * 0.3;
      break;
    case "outward":
    case "inward":
    case "swirl": {
      let ox: number = p[0] - origin[0];
      let oz: number = p[2] - origin[2];
      const length: number = Math.hypot(ox, oz);
      if (length < 1e-4) {
        const angle: number = random() * Math.PI * 2;
        ox = Math.cos(angle);
        oz = Math.sin(angle);
      } else {
        ox /= length;
        oz /= length;
      }
      if (motion === "swirl") {
        // Round the centre, climbing
        d[0] = -oz;
        d[1] = 0.45 + random() * 0.3;
        d[2] = ox;
      } else {
        const sign: number = motion === "outward" ? 1 : -1;
        d[0] = ox * sign;
        d[1] = motion === "outward" ? 0.25 + random() * 0.35 : 0.1;
        d[2] = oz * sign;
      }
      break;
    }
    case "along":
      d[0] = along[0] + (random() - 0.5) * 0.35;
      d[1] = along[1] + (random() - 0.5) * 0.35;
      d[2] = along[2] + (random() - 0.5) * 0.35;
      break;
    case "still":
      d[0] = (random() - 0.5) * 0.2;
      d[1] = (random() - 0.5) * 0.2;
      d[2] = (random() - 0.5) * 0.2;
      break;
  }
}
