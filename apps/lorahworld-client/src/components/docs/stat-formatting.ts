/**
 * Formatting helpers for the wiki's stat lists. Every number the wiki shows
 * is read straight out of the shared registries and tuning constants, so the
 * only work left is presenting it with a unit and without noisy trailing
 * zeroes.
 */

/** Trim a number to at most `maxFractionDigits`, dropping trailing zeroes. */
export function formatNumber(value: number, maxFractionDigits = 2): string {
  if (!Number.isFinite(value)) {
    throw new TypeError("Expected 'value' to be a finite number!");
  }
  return String(Number(value.toFixed(maxFractionDigits)));
}

/** A duration in seconds, e.g. `0.5s`. */
export function formatSeconds(seconds: number): string {
  return `${formatNumber(seconds)}s`;
}

/** A distance in world units, e.g. `2.5 units`. */
export function formatDistance(units: number): string {
  return `${formatNumber(units)} units`;
}

/** A speed in world units per second, e.g. `25 units/s`. */
export function formatSpeed(unitsPerSecond: number): string {
  return `${formatNumber(unitsPerSecond)} units/s`;
}

/** An angle given in radians, rendered in whole degrees, e.g. `120°`. */
export function formatRadiansAsDegrees(radians: number): string {
  return `${formatNumber((radians * 180) / Math.PI, 0)}°`;
}
