// wind.ts
//
// The wind: one direction and strength for the whole world, read off the
// world's clock so every client agrees on it. The weather sets how hard it
// blows (`wind_strength`, eased by the atmosphere); its heading wanders
// slowly over minutes and it gusts over seconds. Clouds drift with it, rain
// slants in it, grass, leaves and banners sway in it, particles are carried
// on it and the ambience howls by it. Pure, so it is unit-testable.

/** Strongest wind speed (world units per second) at wind strength 1, gusting. */
export const MAX_WIND_SPEED = 9 as const satisfies number;

/** How much a gust adds on top of the steady wind, as a share of it. */
export const WIND_GUST_SHARE = 0.45 as const satisfies number;

export interface IWind {
  /** Unit vector the wind blows toward, on the ground plane. */
  x: number;
  z: number;
  /** The heading it blows toward, in radians (atan2(z, x)). */
  heading: number;
  /** The weather's wind strength in [0, 1], unchanged. */
  strength: number;
  /** How strongly it is gusting right now, in [0, 1]. */
  gust: number;
  /** Wind speed now, in world units per second, gusts included. */
  speed: number;
}

/** The wind's heading (radians) at a time on the world's clock: a slow wander. */
export function getWindHeading(world_time_ms: number, seed: number = 0): number {
  const t: number = world_time_ms / 1000;
  const base: number = ((seed % 6283) / 1000) || 0.7;
  return (
    base +
    0.9 * Math.sin(t / 173) +
    0.4 * Math.sin(t / 61 + 1.3) +
    0.15 * Math.sin(t / 23 + 4.1)
  );
}

/** How strongly the wind is gusting (in [0, 1]) at a time on the world's clock. */
export function getWindGust(world_time_ms: number): number {
  const t: number = world_time_ms / 1000;
  const swell: number = 0.5 + 0.5 * Math.sin(t * 0.43) * Math.sin(t * 0.17 + 2);
  const flutter: number = 0.5 + 0.5 * Math.sin(t * 1.9 + Math.sin(t * 0.7));
  return Math.min(1, Math.max(0, swell * 0.75 + flutter * 0.25));
}

/**
 * The wind at a time on the world's clock for a weather wind strength in
 * [0, 1], written into `out` when given (the frame loop reuses one object).
 */
export function resolveWind(
  world_time_ms: number,
  strength: number,
  seed: number = 0,
  out: IWind = { x: 1, z: 0, heading: 0, strength: 0, gust: 0, speed: 0 },
): IWind {
  const heading: number = getWindHeading(world_time_ms, seed);
  const gust: number = getWindGust(world_time_ms);
  const clamped: number = Math.min(1, Math.max(0, Number.isFinite(strength) ? strength : 0));
  out.x = Math.cos(heading);
  out.z = Math.sin(heading);
  out.heading = heading;
  out.strength = clamped;
  out.gust = gust;
  out.speed = MAX_WIND_SPEED * clamped * (1 - WIND_GUST_SHARE + WIND_GUST_SHARE * gust);
  return out;
}
