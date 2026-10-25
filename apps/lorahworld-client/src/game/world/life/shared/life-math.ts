// life-math.ts
//
// The little curves every ambient life effect leans on: clamping, smooth
// steps (either way round), the fade at the edge of an effect's volume and
// blending headings. Pure.

export function clamp01(value: number): number {
  return value <= 0 ? 0 : value >= 1 ? 1 : value;
}

/**
 * Hermite smooth step from `edge0` to `edge1`: 0 at `edge0`, 1 at `edge1`.
 * The edges may run either way (`smoothstep(0.4, 0.1, x)` rises as `x`
 * falls), and equal edges make a hard step.
 */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) {
    return x < edge0 ? 0 : 1;
  }
  const t: number = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** The fractional part, always in [0, 1) (also for negative numbers). */
export function fract(value: number): number {
  return value - Math.floor(value);
}

/**
 * How strongly something `distance` from the middle of an effect's volume
 * shows: fully inside, fading over the last `fade_width` to nothing at
 * `radius` — so particles leave and enter at the edge without popping.
 */
export function edgeFade(distance: number, radius: number, fade_width: number): number {
  return 1 - smoothstep(radius - Math.max(1e-6, fade_width), radius, distance);
}

/** `a` turned toward `b` by `t` along the shorter way round (radians). */
export function lerpAngle(a: number, b: number, t: number): number {
  let delta: number = (b - a) % (Math.PI * 2);
  if (delta > Math.PI) {
    delta -= Math.PI * 2;
  } else if (delta < -Math.PI) {
    delta += Math.PI * 2;
  }
  return a + delta * t;
}

/** Ease `current` toward `target` at `per_second` (exponential, frame-rate independent). */
export function easeToward(current: number, target: number, per_second: number, delta: number): number {
  const t: number = 1 - Math.exp(-per_second * Math.max(0, delta));
  return current + (target - current) * t;
}
