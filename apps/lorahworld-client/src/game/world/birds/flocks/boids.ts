// boids.ts
//
// One fixed step of a flock, boids-style: each bird keeps its distance from
// its neighbours (separation), turns with them (alignment), closes on them
// (cohesion) and is drawn to its own place round the flock's target (the
// path, or the nest at dusk), its speed held between a stall and a sprint,
// levelling out as it goes and pulled up clear of the ground beneath it
// (as last sampled, `refreshBoidFloors`). Mutates the birds in place and
// allocates nothing. Pure otherwise.

export interface IBoid {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Its place round the target (a loose formation, so the flock has a shape). */
  ox: number;
  oy: number;
  oz: number;
  /** How fast its heading turned this step, radians per second (what it banks by). */
  turn_rate: number;
  /** Settled into its nest at dusk: no longer flies. */
  settled: boolean;
  /**
   * The floor under it when last looked at (null off the loaded ground) —
   * refreshed a few times a second by its flock (`refreshBoidFloors`), not
   * every step: a terrain sample is not free, and the ground under a bird
   * changes slowly.
   */
  floor: number | null;
}

/** Refresh the floor under one in `every` of the birds, a different share each step. */
export function refreshBoidFloors(
  boids: readonly IBoid[],
  step: number,
  every: number,
  floorAt: (x: number, z: number) => number | null,
): void {
  for (let i = 0; i < boids.length; i++) {
    if ((step + i) % every === 0) {
      const b = boids[i]!;
      b.floor = floorAt(b.x, b.z);
    }
  }
}

export interface IBoidsParams {
  /** The speed it is drawn to its place at, and its limits. */
  readonly speed: number;
  readonly min_speed: number;
  readonly max_speed: number;
  /** Scales every steering force (1 ordinary). */
  readonly agility: number;
  /** How close two birds may come before pushing apart, and how far they see each other. */
  readonly separation: number;
  readonly neighbour_radius: number;
  /** How high over the floor below it a bird keeps at least. */
  readonly clearance: number;
}

export interface IBoidTarget {
  x: number;
  y: number;
  z: number;
  /** How fast the target itself is moving (what a bird in its place flies at). */
  vx: number;
  vy: number;
  vz: number;
  /** How much of each bird's place round the target counts (0: all to the one point). */
  spread: number;
}

/** How hard a bird closes on its place: the share of the gap it flies at per second, over the target's own speed. */
export const BOID_PLACE_GAIN = 0.7 as const satisfies number;

/** Weights of the steering forces. */
export const BOID_WEIGHTS = {
  separation: 6,
  alignment: 0.9,
  cohesion: 0.35,
  seek: 1.6,
  level: 0.6,
  floor: 6,
} as const;

/** The strongest steering, in world units per second squared, at agility 1. */
export const BOID_MAX_ACCELERATION = 6 as const satisfies number;

/** One step of the flock; each bird keeps clear of its last-seen `floor`. */
export function stepBoids(boids: readonly IBoid[], target: IBoidTarget, params: IBoidsParams, dt: number): void {
  const n: number = boids.length;
  const max_accel: number = BOID_MAX_ACCELERATION * params.agility;
  const sep2: number = params.separation * params.separation;
  const neigh2: number = params.neighbour_radius * params.neighbour_radius;
  for (let i = 0; i < n; i++) {
    const b = boids[i]!;
    if (b.settled) {
      continue;
    }
    let sx = 0, sy = 0, sz = 0;
    let ax = 0, ay = 0, az = 0;
    let cx = 0, cy = 0, cz = 0;
    let neighbours = 0;
    for (let j = 0; j < n; j++) {
      const o = boids[j]!;
      if (j === i || o.settled) {
        continue;
      }
      const dx: number = b.x - o.x;
      const dy: number = b.y - o.y;
      const dz: number = b.z - o.z;
      const d2: number = dx * dx + dy * dy + dz * dz;
      if (d2 < neigh2) {
        neighbours++;
        ax += o.vx;
        ay += o.vy;
        az += o.vz;
        cx += o.x;
        cy += o.y;
        cz += o.z;
        if (d2 < sep2 && d2 > 1e-8) {
          const d: number = Math.sqrt(d2);
          const push: number = (params.separation - d) / (params.separation * d);
          sx += dx * push;
          sy += dy * push;
          sz += dz * push;
        }
      }
    }
    let fx: number = BOID_WEIGHTS.separation * sx;
    let fy: number = BOID_WEIGHTS.separation * sy;
    let fz: number = BOID_WEIGHTS.separation * sz;
    if (neighbours > 0) {
      fx += BOID_WEIGHTS.alignment * (ax / neighbours - b.vx) + BOID_WEIGHTS.cohesion * (cx / neighbours - b.x);
      fy += BOID_WEIGHTS.alignment * (ay / neighbours - b.vy) + BOID_WEIGHTS.cohesion * (cy / neighbours - b.y);
      fz += BOID_WEIGHTS.alignment * (az / neighbours - b.vz) + BOID_WEIGHTS.cohesion * (cz / neighbours - b.z);
    }
    // Drawn to its own place round the target: flying with the target, and
    // closing the gap on top (no faster than its sprint)
    let dvx: number = target.vx + (target.x + b.ox * target.spread - b.x) * BOID_PLACE_GAIN;
    let dvy: number = target.vy + (target.y + b.oy * target.spread - b.y) * BOID_PLACE_GAIN;
    let dvz: number = target.vz + (target.z + b.oz * target.spread - b.z) * BOID_PLACE_GAIN;
    const desired: number = Math.hypot(dvx, dvy, dvz);
    if (desired > params.max_speed) {
      const scale: number = params.max_speed / desired;
      dvx *= scale;
      dvy *= scale;
      dvz *= scale;
    }
    fx += BOID_WEIGHTS.seek * (dvx - b.vx);
    fy += BOID_WEIGHTS.seek * (dvy - b.vy);
    fz += BOID_WEIGHTS.seek * (dvz - b.vz);
    fy -= BOID_WEIGHTS.level * b.vy;
    const floor: number | null = b.floor;
    if (floor !== null && b.y < floor + params.clearance) {
      fy += BOID_WEIGHTS.floor * (floor + params.clearance - b.y);
    }
    fx *= params.agility;
    fy *= params.agility;
    fz *= params.agility;
    const accel: number = Math.hypot(fx, fy, fz);
    if (accel > max_accel) {
      const scale: number = max_accel / accel;
      fx *= scale;
      fy *= scale;
      fz *= scale;
    }
    const ground_speed2: number = b.vx * b.vx + b.vz * b.vz;
    b.turn_rate = ground_speed2 > 1e-6 ? (b.vz * fx - b.vx * fz) / ground_speed2 : 0;
    b.vx += fx * dt;
    b.vy += fy * dt;
    b.vz += fz * dt;
    const speed: number = Math.hypot(b.vx, b.vy, b.vz);
    const clamped: number = Math.min(params.max_speed, Math.max(params.min_speed, speed));
    if (speed > 1e-6 && clamped !== speed) {
      const scale: number = clamped / speed;
      b.vx *= scale;
      b.vy *= scale;
      b.vz *= scale;
    }
  }
  for (let i = 0; i < n; i++) {
    const b = boids[i]!;
    if (!b.settled) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
    }
  }
}
