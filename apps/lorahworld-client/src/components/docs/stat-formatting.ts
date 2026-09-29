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

/**
 * A longer duration in minutes and seconds, e.g. `5 min`, `1 min 30s`, or
 * plain seconds under a minute (`45s`).
 */
export function formatDuration(seconds: number): string {
  const rounded: number = Number(formatNumber(seconds));
  const minutes: number = Math.floor(rounded / 60);
  if (minutes === 0) {
    return formatSeconds(rounded);
  }
  const rest: number = rounded - minutes * 60;
  return rest > 0 ? `${minutes} min ${formatSeconds(rest)}` : `${minutes} min`;
}

/** A fraction as a whole-ish percentage, e.g. `0.15` → `15%`. */
export function formatPercent(fraction: number): string {
  return `${formatNumber(fraction * 100, 1)}%`;
}

/** A list in prose: `Grass, Dirt or Dry grass` (`and` by default). */
export function formatList(
  items: readonly string[],
  conjunction: "and" | "or" = "and",
): string {
  if (items.length <= 1) {
    return items[0] ?? "";
  }
  return `${items.slice(0, -1).join(", ")} ${conjunction} ${items[items.length - 1]}`;
}

/** A terrain type id in words: `DRY_GRASS` → `Dry grass`. */
export function formatTerrainTypeName(terrain_type: string): string {
  const words: string = terrain_type.toLowerCase().replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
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
