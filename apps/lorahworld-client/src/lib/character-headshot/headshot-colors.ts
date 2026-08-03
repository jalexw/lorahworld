/**
 * Minimal hex colour helpers for the headshot rasterizer. The appearance
 * schema only ever carries `#rgb` / `#rrggbb` strings, so this deliberately
 * supports nothing else — anything unparseable falls back to the default
 * appearance rather than throwing, because appearances arrive over the wire.
 */

export interface IRgbColor {
  r: number;
  g: number;
  b: number;
}

/** Parse `#rgb` or `#rrggbb`, or return null if the string is not either. */
export function parseHexColor(value: string): IRgbColor | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) {
    return null;
  }
  const digits: string = match[1]!;
  const expanded: string =
    digits.length === 3
      ? digits
          .split("")
          .map((digit: string): string => digit + digit)
          .join("")
      : digits;
  return {
    r: parseInt(expanded.slice(0, 2), 16),
    g: parseInt(expanded.slice(2, 4), 16),
    b: parseInt(expanded.slice(4, 6), 16),
  };
}

function toHexByte(value: number): string {
  const clamped: number = Math.max(0, Math.min(255, Math.round(value)));
  return clamped.toString(16).padStart(2, "0");
}

export function formatHexColor({ r, g, b }: IRgbColor): string {
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

/**
 * Normalize a colour to lowercase `#rrggbb`, falling back to `fallback` when
 * the value is missing or malformed.
 */
export function normalizeHexColor(
  value: string | undefined,
  fallback: string,
): string {
  const parsed: IRgbColor | null =
    typeof value === "string" ? parseHexColor(value) : null;
  return parsed ? formatHexColor(parsed) : fallback;
}

/**
 * Scale a colour's channels — `factor` below 1 darkens (used for shading
 * features like the mouth out of the skin colour), above 1 lightens.
 */
export function shadeHexColor(value: string, factor: number): string {
  const parsed: IRgbColor | null = parseHexColor(value);
  if (!parsed) {
    return value;
  }
  return formatHexColor({
    r: parsed.r * factor,
    g: parsed.g * factor,
    b: parsed.b * factor,
  });
}
