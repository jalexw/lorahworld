// hemisphere-light.ts
//
// The scene's diffuse light, from the sky above and bounced off the ground
// below — a hemisphere light in place of the old flat ambient light. Faces
// turned up take the sky's colour, faces turned down the ground's, walls a
// mix. The sky's colour is the sky overhead and at the horizon, its hue
// only (normalised to unit luminance) and only partly — a little by day, so
// sunlit grass stays green, more by night, so moonlit ground goes blue —
// with a red cast under a blood moon; the ground's is a warm earthy bounce
// tinted by what the camera stands over (green over grass, white over
// snow). Its strength is the registry's ambient intensity — so an upward
// face is lit exactly as the flat ambient light lit it — plus the diffuse
// share of the sun's twilight light (`sky_scatter`) and the lightning
// flash. Pure: mutates only the `out` it is given.

import { Color } from "three";
import type { TerrainType } from "@lorahworld/common/Terrain";

/** How much of the sky's hue the sky light takes, by day and by night. */
export const SKY_TINT_DAY = 0.22 as const satisfies number;
export const SKY_TINT_NIGHT = 0.55 as const satisfies number;
/** The red a blood moon casts over the sky's light, at full moonlight. */
export const BLOOD_MOON_SKY_TINT = "#ff5a3c" as const satisfies string;
export const BLOOD_MOON_SKY_TINT_STRENGTH = 0.35 as const satisfies number;

/**
 * The registry's ambient intensity is scaled by this: the old flat light
 * lit every face alike, the hemisphere lights walls a little less than the
 * ground, and the sun now lights only the faces turned toward it — so the
 * scene is as bright overall through the day as it was (see the test).
 */
export const HEMISPHERE_GAIN = 1.08 as const satisfies number;

/** Ambient light a full-strength lightning flash adds for its instant. */
export const LIGHTNING_FLASH_AMBIENT = 1.1 as const satisfies number;

export interface IGroundBounce {
  /** The bounced light's hue (sRGB hex). */
  color: `#${string}`;
  /** Its luminance relative to the sky light's (snow throws back more). */
  luminance: number;
}

/** The bounce off ground with none of its own: warm earth. */
export const DEFAULT_GROUND_BOUNCE: IGroundBounce = { color: "#9a7b58", luminance: 0.62 };

export const GROUND_BOUNCES: Readonly<Partial<Record<TerrainType, IGroundBounce>>> = {
  GRASS: { color: "#7f8f52", luminance: 0.6 },
  AUTUMN_GRASS: { color: "#a2763f", luminance: 0.6 },
  DRY_GRASS: { color: "#b39a62", luminance: 0.64 },
  SAND: { color: "#d2b07a", luminance: 0.7 },
  DIRT: { color: "#86613f", luminance: 0.55 },
  STONE: { color: "#8c8782", luminance: 0.6 },
  GRAVEL: { color: "#8f877c", luminance: 0.6 },
  COBBLESTONE: { color: "#978c7e", luminance: 0.6 },
  SNOW: { color: "#eef3ff", luminance: 0.82 },
  ICE: { color: "#dce9ff", luminance: 0.78 },
  OCEAN: { color: "#5f7f8c", luminance: 0.55 },
};

/** The bounce off a ground (warm earth where it has none, or off the terrain). */
export function getGroundBounce(ground: TerrainType | null): IGroundBounce {
  return (ground && GROUND_BOUNCES[ground]) || DEFAULT_GROUND_BOUNCE;
}

const LUMINANCE_R = 0.2126;
const LUMINANCE_G = 0.7152;
const LUMINANCE_B = 0.0722;

/** Relative luminance of a linear colour. */
export function luminanceOf(color: Readonly<Color>): number {
  return LUMINANCE_R * color.r + LUMINANCE_G * color.g + LUMINANCE_B * color.b;
}

/** Scale `color` in place to the given luminance (white if it is black). */
export function setLuminance(color: Color, luminance: number): Color {
  const current: number = luminanceOf(color);
  if (current < 1e-6) {
    return color.setRGB(luminance, luminance, luminance);
  }
  return color.multiplyScalar(luminance / current);
}

/** A ground bounce's colour at its luminance, into `out` (linear). */
export function groundBounceColor(bounce: IGroundBounce, out: Color): Color {
  return setLuminance(out.set(bounce.color), bounce.luminance);
}

export interface IHemisphereLightInputs {
  readonly sky_zenith: Readonly<Color>;
  readonly sky_horizon: Readonly<Color>;
  /** Daylight in [0, 1]: how little of the sky's hue the light takes. */
  daylight: number;
  /** The registry's ambient intensity (eased, weather and moonlight included). */
  ambient_intensity: number;
  /** The sun's twilight light the sky gives as diffuse light (see `sky-light.ts`). */
  sky_scatter: number;
  lightning_flash: number;
  /** How red a blood moon makes the night, in [0, 1] (its moonlight, or 0). */
  blood_moon_glow: number;
  /** The ground's bounce colour (eased by the caller as the ground changes), linear. */
  readonly ground_color: Readonly<Color>;
}

export interface IHemisphereLight {
  /** Unit-luminance sky colour, linear. */
  readonly sky_color: Color;
  readonly ground_color: Color;
  intensity: number;
}

export function createHemisphereLight(): IHemisphereLight {
  return { sky_color: new Color(1, 1, 1), ground_color: new Color(1, 1, 1), intensity: 0 };
}

const skyHue = new Color();
const white = new Color(1, 1, 1);
const bloodTint = new Color();

export function resolveHemisphereLight(
  inputs: IHemisphereLightInputs,
  out: IHemisphereLight,
): IHemisphereLight {
  const daylight: number = Math.min(1, Math.max(0, inputs.daylight));
  const tint: number = SKY_TINT_NIGHT + (SKY_TINT_DAY - SKY_TINT_NIGHT) * daylight;
  setLuminance(skyHue.copy(inputs.sky_zenith).lerp(inputs.sky_horizon, 0.5), 1);
  out.sky_color.copy(white).lerp(skyHue, tint);
  const blood: number = Math.min(1, Math.max(0, inputs.blood_moon_glow));
  if (blood > 0) {
    setLuminance(bloodTint.set(BLOOD_MOON_SKY_TINT), 1);
    out.sky_color.lerp(bloodTint, BLOOD_MOON_SKY_TINT_STRENGTH * blood);
  }
  setLuminance(out.sky_color, 1);
  out.ground_color.copy(inputs.ground_color);
  out.intensity =
    Math.max(0, inputs.ambient_intensity) * HEMISPHERE_GAIN +
    Math.max(0, inputs.sky_scatter) +
    LIGHTNING_FLASH_AMBIENT * Math.max(0, inputs.lightning_flash);
  return out;
}

/**
 * The light an unshadowed face turned along `normal_y` (the y of its unit
 * normal) gets from a hemisphere light, as a luminance: three.js blends the
 * ground colour into the sky colour by `0.5 · normal_y + 0.5`.
 */
export function hemisphereIrradiance(light: Readonly<IHemisphereLight>, normal_y: number): number {
  const weight: number = 0.5 * normal_y + 0.5;
  const sky: number = luminanceOf(light.sky_color);
  const ground: number = luminanceOf(light.ground_color);
  return light.intensity * (ground + (sky - ground) * weight);
}
