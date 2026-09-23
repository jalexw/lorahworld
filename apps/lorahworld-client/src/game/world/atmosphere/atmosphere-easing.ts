// atmosphere-easing.ts
//
// How fast the scene's sky, fog, lights and rain move toward the look the
// world's atmosphere prescribes. Pure, so the timing is unit-testable.

/**
 * How quickly the scene converges on the resolved look, as the fraction of
 * the remaining difference closed per second. Fast enough that the daylight
 * cycle (minutes long) tracks exactly; slow enough that a weather change or
 * a swap between worlds fades over a couple of seconds.
 */
export const ATMOSPHERE_EASE_PER_SECOND = 1.5 as const satisfies number;

/**
 * Fraction of the remaining gap to close this frame for an exponential ease
 * (frame-rate independent).
 */
export function easeFactor(delta_seconds: number): number {
  return 1 - Math.exp(-ATMOSPHERE_EASE_PER_SECOND * delta_seconds);
}

export function moveToward(current: number, target: number, t: number): number {
  return current + (target - current) * t;
}

/**
 * Fraction of the gap to close this frame. The first look resolved from the
 * world's clock is applied outright, so joining a world at night opens on
 * the night sky rather than dimming down from the connecting screen's
 * daylight; every later change (the weather turning, a world swap) eases.
 */
export function atmosphereBlendFactor(
  delta_seconds: number,
  is_first_world_look: boolean,
): number {
  return is_first_world_look ? 1 : easeFactor(delta_seconds);
}
