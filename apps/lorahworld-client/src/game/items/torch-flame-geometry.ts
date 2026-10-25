// torch-flame-geometry.ts
//
// The torch's flame as a teardrop turned on a lathe: round at its base,
// swelling a little, then drawing up to a point — a candle flame's shape
// rather than a cone's. Pure profile maths plus one shared geometry per
// size (built once, like the block shapes; every torch draws the same two).

import { LatheGeometry, Vector2, type BufferGeometry } from "three";

/** How many points the profile has from base to tip, and segments round it. */
const PROFILE_POINTS = 10 as const satisfies number;
const RADIAL_SEGMENTS = 10 as const satisfies number;

/**
 * The flame's radius at `t` of its height (0 base, 1 tip), for a flame of
 * widest radius `radius`: a quarter-sine swell over its lower third closing
 * to a soft round base, then a taper to the point.
 */
export function flameProfileRadius(t: number, radius: number): number {
  const u: number = Math.min(1, Math.max(0, t));
  const swellAt = 0.3;
  if (u <= swellAt) {
    return radius * Math.sin((u / swellAt) * (Math.PI / 2));
  }
  const taper: number = (u - swellAt) / (1 - swellAt);
  return radius * Math.pow(1 - taper, 1.4);
}

/** The flame's profile, base to tip, as lathe points (x radius, y height). */
export function flameProfile(radius: number, height: number): Vector2[] {
  return Array.from({ length: PROFILE_POINTS + 1 }, (_, i) => {
    const t: number = i / PROFILE_POINTS;
    return new Vector2(flameProfileRadius(t, radius), t * height);
  });
}

const geometries = new Map<string, BufferGeometry>();

/** The shared teardrop geometry of a flame this wide and tall (base at y 0). */
export function getFlameGeometry(radius: number, height: number): BufferGeometry {
  const key: string = `${radius}:${height}`;
  let geometry: BufferGeometry | undefined = geometries.get(key);
  if (!geometry) {
    geometry = new LatheGeometry(flameProfile(radius, height), RADIAL_SEGMENTS);
    geometries.set(key, geometry);
  }
  return geometry;
}
