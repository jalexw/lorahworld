// flock-formation.ts
//
// Each bird's place round its flock's target: a loose cluster laid out
// when the flock is made (in the flock's own frame, +z ahead), turned to
// the flock's heading so the whole cluster wheels with it, and every place
// drifting slowly on its own rhythm, so the birds shuffle through the
// flock — overtaking, dropping back, rising and falling — instead of
// holding station like a drill team. The boids' separation keeps them from
// colliding as they do. Pure; allocates nothing.

/** How far a bird's place drifts from its home in the cluster. */
export const FORMATION_DRIFT = 1.6 as const satisfies number;
/** How fast the cluster turns to follow the flock's heading, per second. */
export const FORMATION_TURN_PER_SECOND = 1.5 as const satisfies number;

export interface IFormationBird {
  /** Its home in the cluster, in the flock's frame (+z ahead, +x to the side). */
  readonly hx: number;
  readonly hy: number;
  readonly hz: number;
  /** A fraction of its own, for its drift. */
  readonly seed: number;
  /** Its place round the target now, in the world's axes (what the boids steer for). */
  ox: number;
  oy: number;
  oz: number;
}

/** The shorter way round from one angle to another, in (-PI, PI]. */
export function angleDelta(from: number, to: number): number {
  let delta: number = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) {
    delta -= Math.PI * 2;
  } else if (delta <= -Math.PI) {
    delta += Math.PI * 2;
  }
  return delta;
}

/** The cluster's heading turned toward the flock's direction of travel (unchanged while it hardly moves). */
export function turnFormation(heading: number, vx: number, vz: number, dt: number): number {
  if (Math.hypot(vx, vz) < 0.5) {
    return heading;
  }
  const toward: number = Math.atan2(vx, vz);
  return heading + angleDelta(heading, toward) * Math.min(1, dt * FORMATION_TURN_PER_SECOND);
}

/** Write every bird's place for the cluster's heading at a moment (seconds since the flock arrived). */
export function placeFormation(birds: readonly IFormationBird[], heading: number, time_s: number): void {
  const cos: number = Math.cos(heading);
  const sin: number = Math.sin(heading);
  for (const bird of birds) {
    const s: number = bird.seed;
    const lx: number = bird.hx + FORMATION_DRIFT * Math.sin(time_s * (0.21 + 0.17 * s) + 6.28 * s);
    const lz: number = bird.hz + FORMATION_DRIFT * Math.sin(time_s * (0.17 + 0.13 * s) + 2.1 + 9.1 * s);
    const ly: number = bird.hy + 0.5 * FORMATION_DRIFT * Math.sin(time_s * (0.29 + 0.11 * s) + 4 * s);
    bird.ox = lx * cos + lz * sin;
    bird.oz = lz * cos - lx * sin;
    bird.oy = ly;
  }
}
