// block-weather-uniforms.ts
//
// The weather every block material reads, in one shared set of uniforms:
// the wind (heading on the ground plane, how hard it is blowing with its
// gusts, and the clock it sways to) and how wet the world is. Every
// patched block material holds these very objects (`block-weather-shader.ts`),
// so `BlockWeatherDriver` writes them once a frame from the atmosphere
// frame and every instanced mesh, held block and warm-up mesh follows.

import { Vector4 } from "three";
import type { IAtmosphereFrame } from "../../atmosphere/atmosphere-frame";
import { MAX_WIND_SPEED } from "../../atmosphere/wind";

export interface IBlockWeatherUniforms {
  [uniform: string]: { value: unknown };
  /** (heading x, heading z, force in [0, 1] — strength with its gusts —, seconds). */
  uBlockWind: { value: Vector4 };
  /** How wet the world looks, in [0, 1]. */
  uBlockWetness: { value: number };
}

export function createBlockWeatherUniforms(): IBlockWeatherUniforms {
  return {
    uBlockWind: { value: new Vector4(1, 0, 0, 0) },
    uBlockWetness: { value: 0 },
  };
}

/** The one set every block material shares. */
export const blockWeatherUniforms: IBlockWeatherUniforms = createBlockWeatherUniforms();

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

/**
 * The wind's force on the blocks in [0, 1]: the weather's strength, gusts
 * included (its speed as a share of the strongest gusting wind).
 */
export function blockWindForce(speed: number): number {
  return clamp01(speed / MAX_WIND_SPEED);
}

/** Write this frame's weather into the shared uniforms. Allocates nothing. */
export function advanceBlockWeatherUniforms(
  frame: Pick<IAtmosphereFrame, "wind" | "wetness" | "elapsed">,
  uniforms: IBlockWeatherUniforms = blockWeatherUniforms,
): void {
  const { wind } = frame;
  uniforms.uBlockWind.value.set(wind.x, wind.z, blockWindForce(wind.speed), frame.elapsed);
  uniforms.uBlockWetness.value = clamp01(frame.wetness);
}
