// precipitation-glsl.ts
//
// What the rain's and the snow's vertex shaders share: placing a particle
// from its spot in the tile of falling space at the repeat of that tile that
// lands in the box round the camera (the GPU twin of
// `getPrecipitationOffset` in `precipitation-box.ts`), and fading particles
// out toward the box's sides, top and bottom so its edges never show.

import { Vector3 } from "three";
import type { IPrecipitationBox } from "./precipitation-box";

export const PRECIPITATION_VERTEX_PARS = /* glsl */ `
uniform vec3 uBoxSize;
uniform vec3 uBoxMin;
uniform vec3 uDrift;
uniform vec3 uCameraWrap;

vec3 precipitationOffset(vec3 unit) {
  vec3 p = unit * uBoxSize + uDrift;
  return mod(p - uCameraWrap - uBoxMin, uBoxSize) + uBoxMin;
}

float precipitationEdgeFade(vec3 offset) {
  float side = max(abs(offset.x), abs(offset.z)) / (0.5 * uBoxSize.x);
  float top = uBoxMin.y + uBoxSize.y;
  return (1.0 - smoothstep(0.6, 1.0, side))
    * smoothstep(uBoxMin.y, uBoxMin.y + 1.5, offset.y)
    * (1.0 - smoothstep(top - 3.0, top, offset.y));
}
`;

export interface IPrecipitationBoxUniforms {
  [uniform: string]: { value: unknown };
  uBoxSize: { value: Vector3 };
  uBoxMin: { value: Vector3 };
  /** The drift of the falling space, wrapped to the tile. */
  uDrift: { value: Vector3 };
  /** The camera's position wrapped to the tile. */
  uCameraWrap: { value: Vector3 };
}

export function createPrecipitationBoxUniforms(box: IPrecipitationBox): IPrecipitationBoxUniforms {
  return {
    uBoxSize: { value: new Vector3(box.half_extent * 2, box.top - box.bottom, box.half_extent * 2) },
    uBoxMin: { value: new Vector3(-box.half_extent, box.bottom, -box.half_extent) },
    uDrift: { value: new Vector3() },
    uCameraWrap: { value: new Vector3() },
  };
}
