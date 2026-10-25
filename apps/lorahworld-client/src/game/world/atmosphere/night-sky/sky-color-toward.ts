// sky-color-toward.ts
//
// The sky dome's color in one direction, worked out on the CPU — what the
// moon's unlit part is filled with, so it hides the stars behind it while
// staying all but invisible against the sky around it. It runs the sum
// `sky-dome-material.ts`'s fragment shader runs per pixel (horizon to
// zenith gradient, dusk glow toward the sun's bearing, blood-moon stain,
// haze, lightning) on the same atmosphere frame; keep the two in step.
// Colors are three's linear working space, like the frame's. Allocates
// nothing.

import { Color, type Vector3 } from "three";
import type { IAtmosphereFrame } from "../atmosphere-frame";
import { getBloodMoonStain } from "../sky-dome-material";

/** What of the atmosphere frame the dome's color is read from. */
export type TSkyColorFrame = Pick<
  IAtmosphereFrame,
  | "sky_horizon"
  | "sky_zenith"
  | "dusk_glow"
  | "dusk_glow_strength"
  | "sun_direction"
  | "fog_color"
  | "haze"
  | "lightning_flash"
  | "sky_occlusion"
  | "blood_moon"
  | "daylight"
  | "moon_visibility"
>;

/** The blood moon's stain and the lightning's flash, as the dome mixes them in. */
const BLOOD_STAIN = new Color(0.32, 0.02, 0.015);
const FLASH = new Color(0.55, 0.6, 0.75);
const scratch = new Color();

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/** Write the sky dome's color in `direction` (a unit vector) into `out`. */
export function writeSkyColorToward(frame: TSkyColorFrame, direction: Vector3, out: Color): Color {
  const height: number = direction.y;
  const rise: number = Math.sqrt(clamp01(height));
  out.copy(frame.sky_horizon).lerp(frame.sky_zenith, rise);

  // The dusk glow pooling toward the sun's bearing, low in the sky
  const dx: number = direction.x + 1e-5;
  const dz: number = direction.z + 1e-5;
  const sx: number = frame.sun_direction.x + 1e-5;
  const sz: number = frame.sun_direction.z + 1e-5;
  const facing: number = Math.max(0, (dx * sx + dz * sz) / (Math.hypot(dx, dz) * Math.hypot(sx, sz)));
  const low: number = Math.exp(-Math.max(height + 0.04, 0) * 5);
  const glow: number = frame.dusk_glow_strength * low * (0.22 + 0.78 * facing * facing * facing);
  out.lerp(frame.dusk_glow, clamp01(glow) * 0.85);

  const stain: number = getBloodMoonStain(frame.blood_moon, frame.daylight, frame.moon_visibility);
  if (stain > 0) {
    scratch.copy(BLOOD_STAIN).multiplyScalar(0.35 + 0.65 * rise);
    out.lerp(scratch, stain * 0.55);
  }

  out.lerp(frame.fog_color, clamp01(frame.haze));
  const flash: number = frame.lightning_flash * (1 - frame.sky_occlusion);
  if (flash > 0) {
    out.r += FLASH.r * flash;
    out.g += FLASH.g * flash;
    out.b += FLASH.b * flash;
  }
  return out;
}
