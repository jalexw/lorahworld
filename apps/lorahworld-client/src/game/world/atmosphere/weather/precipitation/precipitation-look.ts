// precipitation-look.ts
//
// How the rain and snow look this frame, from the atmosphere frame: how
// many drops or flakes fall, how opaque, how long the rain's streaks and how
// fast everything falls. Precipitation is 1 for ordinary rain and more in a
// storm (1.6): a storm brings more, longer, faster streaks — or a blizzard
// of flakes. The frame's snow share crossfades rain into snow, and both
// fade out quickly under a roof, in a cave (`sheltered`) or under water
// (`easePrecipitationExposure`). Pure.

/** Rain streaks per unit of precipitation, and the most there can be. */
export const RAIN_STREAKS_PER_INTENSITY = 900 as const satisfies number;
export const RAIN_MAX_STREAKS = 1500 as const satisfies number;
/** Streak opacity at full intensity. */
export const RAIN_MAX_OPACITY = 0.45 as const satisfies number;
/** Streak length (world units) in ordinary rain and in a storm. */
export const RAIN_STREAK_LENGTH = 0.6 as const satisfies number;
export const RAIN_STORM_STREAK_LENGTH = 1.15 as const satisfies number;
/** Fall speed (world units per second) in ordinary rain and in a storm. */
export const RAIN_FALL_SPEED = 22 as const satisfies number;
export const RAIN_STORM_FALL_SPEED = 28 as const satisfies number;
/** How much of the wind's speed the rain is carried sideways at. */
export const RAIN_WIND_CARRY = 1.2 as const satisfies number;

/** Snowflakes per unit of precipitation, and the most there can be. */
export const SNOW_FLAKES_PER_INTENSITY = 1800 as const satisfies number;
export const SNOW_MAX_FLAKES = 3000 as const satisfies number;
export const SNOW_MAX_OPACITY = 0.9 as const satisfies number;
/** Fall speed (world units per second) in ordinary snow and in a blizzard. */
export const SNOW_FALL_SPEED = 1.5 as const satisfies number;
export const SNOW_STORM_FALL_SPEED = 2.6 as const satisfies number;
/** Snow is light: the wind carries it sideways at most of its speed. */
export const SNOW_WIND_CARRY = 0.8 as const satisfies number;
/** A flake's size in world units (each is drawn a whole number of pixels across). */
export const SNOW_FLAKE_SIZE = 0.085 as const satisfies number;

/** How fast rain and snow fade in and out as the camera goes under cover (per second). */
export const EXPOSURE_EASE_PER_SECOND = 6 as const satisfies number;

/** Below this intensity nothing falls. */
const MIN_INTENSITY = 0.004 as const satisfies number;

export interface IRainLook {
  count: number;
  opacity: number;
  streak_length: number;
  fall_speed: number;
}

export interface ISnowLook {
  count: number;
  opacity: number;
  fall_speed: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

/** How stormy the precipitation is, in [0, 1]: 0 up to ordinary rain, 1 at a storm's 1.6. */
export function getStorminess(precipitation: number): number {
  return smoothstep(1, 1.6, finite(precipitation));
}

/** Ease how exposed to the sky the camera is (1 open, 0 under cover or under water). */
export function easePrecipitationExposure(
  current: number,
  sheltered: boolean,
  underwater: boolean,
  delta: number,
): number {
  const target: number = sheltered || underwater ? 0 : 1;
  const t: number = 1 - Math.exp(-EXPOSURE_EASE_PER_SECOND * Math.max(0, finite(delta)));
  return current + (target - current) * t;
}

function particleCount(intensity: number, per_intensity: number, max: number): number {
  return intensity < MIN_INTENSITY ? 0 : Math.min(max, Math.ceil(per_intensity * intensity));
}

/** The rain's look: the precipitation not falling as snow, where the sky reaches. */
export function resolveRainLook(
  precipitation: number,
  snow: number,
  exposure: number,
  out: IRainLook,
): IRainLook {
  const intensity: number = Math.max(0, finite(precipitation) * (1 - finite(snow)) * finite(exposure));
  const storm: number = getStorminess(precipitation);
  out.count = particleCount(intensity, RAIN_STREAKS_PER_INTENSITY, RAIN_MAX_STREAKS);
  out.opacity = out.count > 0 ? RAIN_MAX_OPACITY * Math.min(1, intensity) * (1 + 0.2 * storm) : 0;
  out.streak_length = RAIN_STREAK_LENGTH + (RAIN_STORM_STREAK_LENGTH - RAIN_STREAK_LENGTH) * storm;
  out.fall_speed = RAIN_FALL_SPEED + (RAIN_STORM_FALL_SPEED - RAIN_FALL_SPEED) * storm;
  return out;
}

/** The snow's look: the precipitation falling as snow, where the sky reaches. */
export function resolveSnowLook(
  precipitation: number,
  snow: number,
  exposure: number,
  out: ISnowLook,
): ISnowLook {
  const intensity: number = Math.max(0, finite(precipitation) * finite(snow) * finite(exposure));
  const storm: number = getStorminess(precipitation);
  out.count = particleCount(intensity, SNOW_FLAKES_PER_INTENSITY, SNOW_MAX_FLAKES);
  out.opacity = out.count > 0 ? SNOW_MAX_OPACITY * Math.min(1, intensity) : 0;
  out.fall_speed = SNOW_FALL_SPEED + (SNOW_STORM_FALL_SPEED - SNOW_FALL_SPEED) * storm;
  return out;
}

/**
 * How brightly the falling rain or snow is lit, from the scene's light:
 * about 1 on a clear day, dim at night, and a lightning flash lights it up.
 */
export function getPrecipitationLight(ambient: number, directional: number, flash: number): number {
  const lit: number = 0.22 + 0.6 * (finite(ambient) + 0.5 * finite(directional));
  return Math.min(1.1, Math.max(0.22, lit)) + 0.9 * Math.max(0, finite(flash));
}
