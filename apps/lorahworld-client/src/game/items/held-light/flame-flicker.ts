// flame-flicker.ts
//
// How bright a small hand-held flame burns from moment to moment: a quick
// waver and a faster flutter on top, never dropping out — and how much of
// it shows against the day: a torch is for the dark, so in broad daylight
// only a little of its glow is drawn. Pure.

/** The share of a held light's brightness left in full daylight. */
export const HELD_LIGHT_DAYLIGHT_SHARE = 0.3 as const satisfies number;

/**
 * The flame's intensity at `time_seconds`: `base`, wavering by up to
 * `flicker` of itself; `phase` keeps two flames out of step.
 */
export function flameFlickerIntensity(
  time_seconds: number,
  phase: number,
  base: number,
  flicker: number,
): number {
  const waver: number =
    Math.sin(time_seconds * 7.9 + phase) * 0.55 +
    Math.sin(time_seconds * 17.3 + phase * 1.9) * 0.3 +
    Math.sin(time_seconds * 31.1 + phase * 0.7) * 0.15;
  return base * (1 + waver * flicker);
}

/** How much of a held light shows at a daylight factor in [0, 1] (1 at night). */
export function heldLightDaylightScale(daylight: number): number {
  const day: number = Math.min(1, Math.max(0, daylight));
  return 1 - (1 - HELD_LIGHT_DAYLIGHT_SHARE) * day;
}
