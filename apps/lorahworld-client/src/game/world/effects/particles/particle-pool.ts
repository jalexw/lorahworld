// particle-pool.ts
//
// The particles of the spells' effects — sparks off a fireball, droplets
// off a waterball, dust off a boulder, motes round a buff — as one flat,
// fixed-size pool of numbers: where each is, how it moves (its velocity,
// the gravity pulling it and the drag slowing it), how old it is and how
// long it lives, and how its size and colour change over its life. Pure:
// stepping and reading it allocate nothing, so it runs every frame; a full
// pool overwrites its oldest-written slots rather than growing.

/** The numbers kept per particle, at these offsets (`STRIDE` in all). */
const Field = {
  X: 0,
  Y: 1,
  Z: 2,
  VX: 3,
  VY: 4,
  VZ: 5,
  AGE: 6,
  LIFE: 7,
  SIZE_START: 8,
  SIZE_END: 9,
  R: 10,
  G: 11,
  B: 12,
  R_END: 13,
  G_END: 14,
  B_END: 15,
  ALPHA: 16,
  GRAVITY: 17,
  DRAG: 18,
  STRIDE: 19,
} as const;

export const PARTICLE_STRIDE: number = Field.STRIDE;

export interface IParticlePool {
  readonly capacity: number;
  /** Particles alive, packed at the front. */
  count: number;
  /** Where the next particle goes once the pool is full. */
  cursor: number;
  readonly data: Float32Array;
}

/** One particle as it is born. Colours are linear rgb. */
export interface IParticleSpawn {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Seconds it lives. */
  life: number;
  size_start: number;
  size_end: number;
  r: number;
  g: number;
  b: number;
  r_end: number;
  g_end: number;
  b_end: number;
  /** Its opacity at its brightest. */
  alpha: number;
  /** Downward pull, units per second squared (negative floats it up). */
  gravity: number;
  /** How quickly it slows, per second (0: never). */
  drag: number;
}

/** A particle read back for drawing. */
export interface IParticleSample {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  size: number;
}

export function createParticlePool(capacity: number): IParticlePool {
  return { capacity, count: 0, cursor: 0, data: new Float32Array(capacity * Field.STRIDE) };
}

export function createParticleSample(): IParticleSample {
  return { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, alpha: 0, size: 0 };
}

/** Add a particle — over the oldest-written slot once the pool is full. */
export function emitParticle(pool: IParticlePool, spawn: IParticleSpawn): void {
  if (!(spawn.life > 0) || pool.capacity === 0) {
    return;
  }
  let index: number;
  if (pool.count < pool.capacity) {
    index = pool.count++;
  } else {
    index = pool.cursor;
    pool.cursor = (pool.cursor + 1) % pool.capacity;
  }
  const o: number = index * Field.STRIDE;
  const d: Float32Array = pool.data;
  d[o + Field.X] = spawn.x;
  d[o + Field.Y] = spawn.y;
  d[o + Field.Z] = spawn.z;
  d[o + Field.VX] = spawn.vx;
  d[o + Field.VY] = spawn.vy;
  d[o + Field.VZ] = spawn.vz;
  d[o + Field.AGE] = 0;
  d[o + Field.LIFE] = spawn.life;
  d[o + Field.SIZE_START] = spawn.size_start;
  d[o + Field.SIZE_END] = spawn.size_end;
  d[o + Field.R] = spawn.r;
  d[o + Field.G] = spawn.g;
  d[o + Field.B] = spawn.b;
  d[o + Field.R_END] = spawn.r_end;
  d[o + Field.G_END] = spawn.g_end;
  d[o + Field.B_END] = spawn.b_end;
  d[o + Field.ALPHA] = spawn.alpha;
  d[o + Field.GRAVITY] = spawn.gravity;
  d[o + Field.DRAG] = spawn.drag;
}

/**
 * Move every particle on by `dt` seconds — gravity, then drag, then the
 * step — and drop the ones whose life is over (the last alive takes the
 * gap, so the living stay packed at the front).
 */
export function stepParticlePool(pool: IParticlePool, dt: number): void {
  if (!(dt > 0)) {
    return;
  }
  const d: Float32Array = pool.data;
  let i = 0;
  while (i < pool.count) {
    const o: number = i * Field.STRIDE;
    const age: number = d[o + Field.AGE]! + dt;
    if (age >= d[o + Field.LIFE]!) {
      const last: number = (pool.count - 1) * Field.STRIDE;
      if (last !== o) {
        d.copyWithin(o, last, last + Field.STRIDE);
      }
      pool.count--;
      continue;
    }
    d[o + Field.AGE] = age;
    d[o + Field.VY] = d[o + Field.VY]! - d[o + Field.GRAVITY]! * dt;
    const damping: number = Math.exp(-d[o + Field.DRAG]! * dt);
    d[o + Field.VX] = d[o + Field.VX]! * damping;
    d[o + Field.VY] = d[o + Field.VY]! * damping;
    d[o + Field.VZ] = d[o + Field.VZ]! * damping;
    d[o + Field.X] = d[o + Field.X]! + d[o + Field.VX]! * dt;
    d[o + Field.Y] = d[o + Field.Y]! + d[o + Field.VY]! * dt;
    d[o + Field.Z] = d[o + Field.Z]! + d[o + Field.VZ]! * dt;
    i++;
  }
  if (pool.cursor >= Math.max(1, pool.count)) {
    pool.cursor = 0;
  }
}

/** How bright a particle is through its life: a quick swell, then fading away over the rest. */
export function particleEnvelope(life_share: number): number {
  const t: number = Math.min(1, Math.max(0, life_share));
  if (t < 0.08) {
    return t / 0.08;
  }
  const fade: number = (1 - t) / 0.92;
  return fade * (2 - fade);
}

/** Read particle `index` as it is to be drawn now: its place, colour, opacity and size. */
export function sampleParticle(pool: IParticlePool, index: number, out: IParticleSample): IParticleSample {
  const d: Float32Array = pool.data;
  const o: number = index * Field.STRIDE;
  const t: number = d[o + Field.AGE]! / d[o + Field.LIFE]!;
  out.x = d[o + Field.X]!;
  out.y = d[o + Field.Y]!;
  out.z = d[o + Field.Z]!;
  out.r = d[o + Field.R]! + (d[o + Field.R_END]! - d[o + Field.R]!) * t;
  out.g = d[o + Field.G]! + (d[o + Field.G_END]! - d[o + Field.G]!) * t;
  out.b = d[o + Field.B]! + (d[o + Field.B_END]! - d[o + Field.B]!) * t;
  out.alpha = d[o + Field.ALPHA]! * particleEnvelope(t);
  out.size = d[o + Field.SIZE_START]! + (d[o + Field.SIZE_END]! - d[o + Field.SIZE_START]!) * t;
  return out;
}

/** Drop every particle (leaving a world). */
export function clearParticlePool(pool: IParticlePool): void {
  pool.count = 0;
  pool.cursor = 0;
}
