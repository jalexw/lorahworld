// sky-light.ts
//
// Where the scene's directional light shines from, in what colour and how
// strongly: from the sun by day and from the moon by night. Each fades out
// as it sinks to the horizon and in as it rises, so through dusk and dawn
// the light crossfades from one to the other (weighted by how much each
// gives), and it is never allowed to come from below the horizon — or even
// to graze it: the light's elevation is held above `MIN_LIGHT_ELEVATION_Y`
// so shadows stay a sensible length. The sun is golden-orange low in the
// sky (its sprite's tint, `getSunTint`) and white overhead, washed out by
// cloud; the moon is a cool silver-blue — deep red on a blood moon — and
// modest. The sun's brightness is the atmosphere registry's directional
// intensity (weather included); what it cannot deliver while it is low or
// gone (the registry's twilight light) is handed to the sky's diffuse light
// as `sky_scatter`. A world with no open sky (a cavern) keeps the old fixed
// light, without shadows. Pure: mutates only the `out` it is given.

import { Color, SRGBColorSpace, Vector3 } from "three";
import { SUN_TINT_HIGH, SUN_TINT_HIGH_ABOVE_HEIGHT, SUN_TINT_LOW } from "../celestial-sphere";
import { DIRECTIONAL_LIGHT_POSITION } from "../scene-lighting";

/** Heights (a direction's y) over which the sun or moon fades in as it rises. */
export const SKY_LIGHT_FADE_START_HEIGHT = -0.01 as const satisfies number;
export const SKY_LIGHT_FADE_END_HEIGHT = 0.12 as const satisfies number;
/** The lowest the light shines from (the y of its direction): about 9°. */
export const MIN_LIGHT_ELEVATION_Y = 0.16 as const satisfies number;

/** The moonlight's intensity under a clear, full moon at midnight. */
export const MOONLIGHT_INTENSITY = 0.25 as const satisfies number;
export const MOONLIGHT_COLOR = "#b4c6ff" as const satisfies string;
export const BLOOD_MOONLIGHT_COLOR = "#d8452c" as const satisfies string;

/** How dark each light's shadows are at full strength (the sky's light fills them). */
export const SUN_SHADOW_STRENGTH = 0.9 as const satisfies number;
export const MOON_SHADOW_STRENGTH = 0.4 as const satisfies number;
/** Below this light there are no shadows at all; they reach full strength at the second. */
export const SHADOW_MIN_INTENSITY = 0.04 as const satisfies number;
export const SHADOW_FULL_INTENSITY = 0.2 as const satisfies number;

/** The share of the sun's undelivered (twilight) light the sky gives as diffuse light. */
export const SKY_SCATTER_SHARE = 0.5 as const satisfies number;
/**
 * The share of a low sun's light the sky adds as diffuse light besides —
 * a low sun's light comes as much off the bright sky round it as straight
 * from it — fading out as the sun climbs between the two heights.
 */
export const LOW_SUN_SKY_FILL = 0.35 as const satisfies number;
export const LOW_SUN_FILL_FULL_BELOW_HEIGHT = 0.15 as const satisfies number;
export const LOW_SUN_FILL_GONE_ABOVE_HEIGHT = 0.7 as const satisfies number;

/** Where the light comes from where there is no sky: the old fixed light. */
export const SKYLESS_LIGHT_DIRECTION: Readonly<Vector3> = new Vector3(
  ...DIRECTIONAL_LIGHT_POSITION,
).normalize();

type ReadonlyVec3 = Readonly<Pick<Vector3, "x" | "y" | "z">>;

export interface ISkyLightInputs {
  /** Unit vectors toward the sun and the moon (+y up). */
  readonly sun_direction: ReadonlyVec3;
  readonly moon_direction: ReadonlyVec3;
  /** The atmosphere registry's directional intensity (eased, weather included). */
  directional_intensity: number;
  /** How much of the sun shows through the weather, in [0, 1]. */
  sun_visibility: number;
  /** Moonlight on the world, in [0, 1] (the frame's `moon_light`). */
  moon_light: number;
  blood_moon: boolean;
  /** Whether the atmosphere has a sun crossing its sky, and a moon. */
  has_sun: boolean;
  has_moon: boolean;
}

export type SkyLightSource = "sun" | "moon" | "none";

export interface ISkyLight {
  /** Unit vector toward the light (never below `MIN_LIGHT_ELEVATION_Y`). */
  readonly direction: Vector3;
  /** The light's colour, in three's linear working space. */
  readonly color: Color;
  intensity: number;
  /** How dark its shadows are, in [0, 1] (0 = none). */
  shadow_strength: number;
  /**
   * Diffuse light the sky adds: the sun's light it cannot deliver directly
   * while low or gone, and the bright sky round a low sun.
   */
  sky_scatter: number;
  /** Which light dominates. */
  source: SkyLightSource;
}

export function createSkyLight(): ISkyLight {
  return {
    direction: SKYLESS_LIGHT_DIRECTION.clone(),
    color: new Color(1, 1, 1),
    intensity: 0,
    shadow_strength: 0,
    sky_scatter: 0,
    source: "none",
  };
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** How much of a sun or moon at a height lights the world, in [0, 1]. */
export function getSkyLightHorizonFade(height: number): number {
  return smoothstep(SKY_LIGHT_FADE_START_HEIGHT, SKY_LIGHT_FADE_END_HEIGHT, height);
}

/**
 * `direction` raised, if need be, to at least `min_y` (keeping its compass
 * heading), into `out`. A straight-down or horizontal-less direction rises
 * toward the east.
 */
export function liftToMinElevation(
  direction: ReadonlyVec3,
  out: Vector3,
  min_y: number = MIN_LIGHT_ELEVATION_Y,
): Vector3 {
  if (direction.y >= min_y) {
    return out.set(direction.x, direction.y, direction.z).normalize();
  }
  const horizontal: number = Math.hypot(direction.x, direction.z);
  const across: number = Math.sqrt(1 - min_y * min_y);
  if (horizontal < 1e-6) {
    return out.set(across, min_y, 0);
  }
  return out.set((direction.x / horizontal) * across, min_y, (direction.z / horizontal) * across);
}

const sunDirection = new Vector3();
const moonDirection = new Vector3();
const sunColor = new Color();
const moonColor = new Color();

/**
 * The sun's light colour at a height — its sprite's tint (`getSunTint`),
 * computed in place so nothing is allocated per frame — washed toward white
 * by cloud (`clearness` 0).
 */
export function getSunLightColor(height: number, clearness: number, out: Color): Color {
  const high: number = smoothstep(0, SUN_TINT_HIGH_ABOVE_HEIGHT, height);
  const amount: number = clamp01(clearness);
  return out.setRGB(
    1 + (SUN_TINT_LOW[0] + (SUN_TINT_HIGH[0] - SUN_TINT_LOW[0]) * high - 1) * amount,
    1 + (SUN_TINT_LOW[1] + (SUN_TINT_HIGH[1] - SUN_TINT_LOW[1]) * high - 1) * amount,
    1 + (SUN_TINT_LOW[2] + (SUN_TINT_HIGH[2] - SUN_TINT_LOW[2]) * high - 1) * amount,
    SRGBColorSpace,
  );
}

/**
 * Resolve this frame's sky light into `out`. With no light at all the
 * direction and colour are left as they were, so shadows do not jump.
 */
export function resolveSkyLight(inputs: ISkyLightInputs, out: ISkyLight): ISkyLight {
  if (!inputs.has_sun && !inputs.has_moon) {
    out.direction.copy(SKYLESS_LIGHT_DIRECTION);
    out.color.setRGB(1, 1, 1);
    out.intensity = Math.max(0, inputs.directional_intensity);
    out.shadow_strength = 0;
    out.sky_scatter = 0;
    out.source = "none";
    return out;
  }
  const registry: number = Math.max(0, inputs.directional_intensity);
  const sunFade: number = inputs.has_sun ? getSkyLightHorizonFade(inputs.sun_direction.y) : 0;
  const sunIntensity: number = registry * sunFade;
  const moonFade: number = inputs.has_moon ? getSkyLightHorizonFade(inputs.moon_direction.y) : 0;
  const moonIntensity: number = MOONLIGHT_INTENSITY * clamp01(inputs.moon_light) * moonFade;
  const total: number = sunIntensity + moonIntensity;
  out.intensity = total;
  const lowSun: number =
    1 - smoothstep(LOW_SUN_FILL_FULL_BELOW_HEIGHT, LOW_SUN_FILL_GONE_ABOVE_HEIGHT, inputs.sun_direction.y);
  out.sky_scatter =
    registry * (1 - sunFade) * SKY_SCATTER_SHARE + sunIntensity * lowSun * LOW_SUN_SKY_FILL;

  if (total <= 1e-6) {
    out.shadow_strength = 0;
    out.source = "none";
    return out;
  }

  liftToMinElevation(inputs.sun_direction, sunDirection);
  liftToMinElevation(inputs.moon_direction, moonDirection);
  out.direction
    .copy(sunDirection)
    .multiplyScalar(sunIntensity)
    .addScaledVector(moonDirection, moonIntensity);
  if (out.direction.lengthSq() < 1e-12) {
    out.direction.copy(sunIntensity >= moonIntensity ? sunDirection : moonDirection);
  }
  liftToMinElevation(out.direction.normalize(), out.direction);

  getSunLightColor(inputs.sun_direction.y, inputs.sun_visibility, sunColor);
  moonColor.set(inputs.blood_moon ? BLOOD_MOONLIGHT_COLOR : MOONLIGHT_COLOR);
  out.color
    .copy(sunColor)
    .multiplyScalar(sunIntensity / total)
    .add(moonColor.multiplyScalar(moonIntensity / total));

  const strength: number =
    (SUN_SHADOW_STRENGTH * clamp01(inputs.sun_visibility) * sunIntensity +
      MOON_SHADOW_STRENGTH * moonIntensity) /
    total;
  out.shadow_strength = strength * smoothstep(SHADOW_MIN_INTENSITY, SHADOW_FULL_INTENSITY, total);
  out.source = sunIntensity >= moonIntensity ? "sun" : "moon";
  return out;
}
