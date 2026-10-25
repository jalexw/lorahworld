// bird-math.ts — the few easing helpers the bird effects share. Pure.

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Step `current` toward `target` by at most `max_step`, landing on it exactly. */
export function approach(current: number, target: number, max_step: number): number {
  const step: number = Math.max(0, max_step);
  return current < target ? Math.min(target, current + step) : Math.max(target, current - step);
}

/** The fractional part of a number, in [0, 1). */
export function fract(value: number): number {
  return value - Math.floor(value);
}
