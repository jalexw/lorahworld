// celestial-sphere.ts
//
// Where the sun, the moon and the stars sit in the sky at a time of day. The sky is
// modelled as one sphere turning about a fixed pole once per in-game day: the
// sun rides its equator, so it rises due east at sunrise (phase 0), climbs to
// its highest in the southern sky at noon, sets due west at sunset and passes
// under the northern horizon at midnight — crossing the horizon exactly when
// `getSunHeight` in `WorldTime.ts` does, so the daylight and the sun agree.
// The stars are fixed on the same sphere and wheel round the pole through the
// night. The moon rides the sun's path a share of a day behind it — its
// cycle phase (see `moon.ts` in the common package): beside the sun when new,
// half a day behind (rising at sunset, highest at midnight) when full. Pure
// math, so it is unit-testable without a renderer.
//
// World axes: +x is east, -z is north (as on the map), +y is up.

export type Vec3 = readonly [x: number, y: number, z: number];

/**
 * How far north of the equator the world sits. It tilts the sun's path
 * toward the south (a noon sun stands 90° − this above the horizon) and
 * raises the pole the stars turn about this far above the northern horizon.
 */
export const CELESTIAL_LATITUDE_RADIANS = (35 * Math.PI) / 180;

/** The axis the sky turns about: up from the northern horizon by the latitude. */
export function getCelestialPole(
  latitude: number = CELESTIAL_LATITUDE_RADIANS,
): Vec3 {
  return [0, Math.sin(latitude), -Math.cos(latitude)];
}

/**
 * How far the sky has turned about the pole at a phase (radians, about
 * {@link getCelestialPole} by the right-hand rule). The sky turns east to
 * west, which about a northern pole is a negative rotation.
 */
export function getSkyRotationAngle(phase: number): number {
  return -2 * Math.PI * phase;
}

/**
 * The sun's place on the turning sphere before any turn: due east on the
 * horizon, which is where it rises at phase 0.
 */
export const SUN_AT_SUNRISE: Vec3 = [1, 0, 0];

/** Unit direction from the viewer toward the sun at a phase of the day. */
export function getSunDirection(
  phase: number,
  latitude: number = CELESTIAL_LATITUDE_RADIANS,
): Vec3 {
  const angle: number = 2 * Math.PI * phase;
  const height: number = Math.sin(angle);
  return [Math.cos(angle), height * Math.cos(latitude), height * Math.sin(latitude)];
}

/**
 * Unit direction from the viewer toward the moon at a phase of the day,
 * given the moon's cycle phase (0 new — with the sun —, 0.5 full —
 * opposite it): the sun's place that many days earlier in the day.
 */
export function getMoonDirection(
  phase: number,
  moon_cycle_phase: number,
  latitude: number = CELESTIAL_LATITUDE_RADIANS,
): Vec3 {
  return getSunDirection(phase - moon_cycle_phase, latitude);
}

/** Rotate a vector about a unit axis by an angle (Rodrigues' formula, right-handed). */
export function rotateAboutAxis(v: Vec3, axis: Vec3, angle: number): Vec3 {
  const cos: number = Math.cos(angle);
  const sin: number = Math.sin(angle);
  const dot: number = v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2];
  const cross: Vec3 = [
    axis[1] * v[2] - axis[2] * v[1],
    axis[2] * v[0] - axis[0] * v[2],
    axis[0] * v[1] - axis[1] * v[0],
  ];
  return [
    v[0] * cos + cross[0] * sin + axis[0] * dot * (1 - cos),
    v[1] * cos + cross[1] * sin + axis[1] * dot * (1 - cos),
    v[2] * cos + cross[2] * sin + axis[2] * dot * (1 - cos),
  ];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Sun heights (the sine of its elevation, i.e. its direction's y) between
 * which it sinks out of sight. Terrain in front of the sun hides it anyway;
 * this keeps it from showing below the horizon past the edge of the loaded
 * terrain, while letting most of the disc sink before it goes.
 */
export const SUN_HIDDEN_BELOW_HEIGHT = -0.08 as const satisfies number;
export const SUN_WHOLE_ABOVE_HEIGHT = 0.02 as const satisfies number;

/** How much of the sun shows at a height, in [0, 1] (1 above the horizon, 0 below it). */
export function getSunHorizonFade(sun_height: number): number {
  return smoothstep(SUN_HIDDEN_BELOW_HEIGHT, SUN_WHOLE_ABOVE_HEIGHT, sun_height);
}

/** The sun's tint high in the sky, and low on the horizon at sunrise and sunset. */
export const SUN_TINT_HIGH: Vec3 = [1, 1, 1];
export const SUN_TINT_LOW: Vec3 = [1, 0.62, 0.36];
/** Height above which the sun has lost all of its horizon glow. */
export const SUN_TINT_HIGH_ABOVE_HEIGHT = 0.4 as const satisfies number;

/** A multiplier on the sun sprite's colors: white overhead, orange near the horizon. */
export function getSunTint(sun_height: number): Vec3 {
  const t: number = smoothstep(0, SUN_TINT_HIGH_ABOVE_HEIGHT, sun_height);
  return [
    SUN_TINT_LOW[0] + (SUN_TINT_HIGH[0] - SUN_TINT_LOW[0]) * t,
    SUN_TINT_LOW[1] + (SUN_TINT_HIGH[1] - SUN_TINT_LOW[1]) * t,
    SUN_TINT_LOW[2] + (SUN_TINT_HIGH[2] - SUN_TINT_LOW[2]) * t,
  ];
}
