// flame-flicker.ts
//
// How bright a small hand-held flame burns from moment to moment: a quick
// waver and a faster flutter on top, never dropping out. Pure.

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
