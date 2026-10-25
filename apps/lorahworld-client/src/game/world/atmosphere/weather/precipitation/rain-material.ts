// rain-material.ts
//
// The rain's streaks: one line per drop, from its head back along its fall
// (`uStreak`: down and upwind, slanted by the wind and longer in a storm),
// placed in the box round the camera by the shared precipitation GLSL,
// tinted by the scene's light and fogged like the scene.

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from "three";
import type { IPrecipitationBox } from "./precipitation-box";
import { seededUnitPositions } from "./precipitation-field";
import { createPrecipitationBoxUniforms, PRECIPITATION_VERTEX_PARS, type IPrecipitationBoxUniforms } from "./precipitation-glsl";

const RAIN_VERTEX_SHADER = /* glsl */ `
#include <fog_pars_vertex>
${PRECIPITATION_VERTEX_PARS}
attribute float aEnd;
uniform vec3 uStreak;
varying float vFade;

void main() {
  vec3 offset = precipitationOffset(position);
  vFade = precipitationEdgeFade(offset);
  vec4 mvPosition = viewMatrix * vec4(cameraPosition + offset + uStreak * aEnd, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const RAIN_FRAGMENT_SHADER = /* glsl */ `
#include <fog_pars_fragment>
uniform vec3 uColor;
uniform float uOpacity;
varying float vFade;

void main() {
  gl_FragColor = vec4(uColor, uOpacity * vFade);
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

export interface IRainUniforms extends IPrecipitationBoxUniforms {
  /** From a drop's head to its tail (world units). */
  uStreak: { value: Vector3 };
  uColor: { value: Color };
  uOpacity: { value: number };
}

export type RainMaterial = ShaderMaterial & { uniforms: IRainUniforms };

export function createRainMaterial(box: IPrecipitationBox): RainMaterial {
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    ...createPrecipitationBoxUniforms(box),
    uStreak: { value: new Vector3(0, 0.6, 0) },
    uColor: { value: new Color() },
    uOpacity: { value: 0 },
  } as IRainUniforms;
  return new ShaderMaterial({
    uniforms,
    vertexShader: RAIN_VERTEX_SHADER,
    fragmentShader: RAIN_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    fog: true,
  }) as RainMaterial;
}

/**
 * `count` streaks, two vertices each (head and tail) at the same place in
 * the tile, told apart by `aEnd`. Draws nothing until given a draw range.
 */
export function createRainGeometry(count: number, seed: number): BufferGeometry {
  const units: Float32Array = seededUnitPositions(count, seed);
  const positions = new Float32Array(count * 2 * 3);
  const ends = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    for (let end = 0; end < 2; end++) {
      const v: number = i * 2 + end;
      positions[v * 3] = units[i * 3]!;
      positions[v * 3 + 1] = units[i * 3 + 1]!;
      positions[v * 3 + 2] = units[i * 3 + 2]!;
      ends[v] = end;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aEnd", new BufferAttribute(ends, 1));
  geometry.setDrawRange(0, 0);
  return geometry;
}
