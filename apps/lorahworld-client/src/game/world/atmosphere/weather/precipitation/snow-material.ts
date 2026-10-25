// snow-material.ts
//
// The snow's flakes: square points a whole number of pixels across (crisp,
// like the stars and the game's pixel art) — the nearer, bigger ones little
// pixel crosses — fluttering round their drifting places in the box round
// the camera, tinted by the scene's light and fogged like the scene. Flakes
// right in front of the camera fade out rather than fill the view.

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from "three";
import type { IPrecipitationBox } from "./precipitation-box";
import { seededPhases, seededUnitPositions } from "./precipitation-field";
import { createPrecipitationBoxUniforms, PRECIPITATION_VERTEX_PARS, type IPrecipitationBoxUniforms } from "./precipitation-glsl";

/** The most pixels (CSS) a flake is drawn across. */
export const SNOW_MAX_FLAKE_PIXELS = 5 as const satisfies number;

const SNOW_VERTEX_SHADER = /* glsl */ `
#include <fog_pars_vertex>
${PRECIPITATION_VERTEX_PARS}
attribute float aPhase;
uniform float uTime;
uniform float uFlakeSize;
uniform float uFlutter;
uniform float uViewportHalfHeight;
uniform float uPixelRatio;
varying float vFade;
varying float vPixels;

void main() {
  vec3 offset = precipitationOffset(position);
  float phase = aPhase * 6.2831853;
  offset.x += sin(uTime * (0.8 + aPhase * 0.9) + phase) * uFlutter;
  offset.z += cos(uTime * (0.6 + aPhase * 0.7) + phase * 1.7) * uFlutter;
  vec4 mvPosition = viewMatrix * vec4(cameraPosition + offset, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float depth = max(-mvPosition.z, 0.05);
  float size = uFlakeSize * (0.6 + 0.8 * fract(aPhase * 7.31));
  float pixels = min(size * projectionMatrix[1][1] * uViewportHalfHeight / depth, ${SNOW_MAX_FLAKE_PIXELS}.0);
  vPixels = max(1.0, floor(pixels + 0.5));
  gl_PointSize = floor(vPixels * uPixelRatio + 0.5);
  vFade = precipitationEdgeFade(offset) * smoothstep(0.25, 0.9, depth);
  #include <fog_vertex>
}
`;

const SNOW_FRAGMENT_SHADER = /* glsl */ `
#include <fog_pars_fragment>
uniform vec3 uColor;
uniform float uOpacity;
varying float vFade;
varying float vPixels;

void main() {
  // Flakes three or more pixels across are crosses: their corners left out
  vec2 c = abs(gl_PointCoord - 0.5);
  if (vPixels >= 3.0 && c.x > 0.18 && c.y > 0.18) discard;
  gl_FragColor = vec4(uColor, uOpacity * vFade);
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

export interface ISnowUniforms extends IPrecipitationBoxUniforms {
  /** Seconds, for the flutter. */
  uTime: { value: number };
  /** A flake's size in world units. */
  uFlakeSize: { value: number };
  /** How far a flake flutters round its place (world units). */
  uFlutter: { value: number };
  /** Half the canvas's height in CSS pixels, and the device pixel ratio. */
  uViewportHalfHeight: { value: number };
  uPixelRatio: { value: number };
  uColor: { value: Color };
  uOpacity: { value: number };
}

export type SnowMaterial = ShaderMaterial & { uniforms: ISnowUniforms };

export function createSnowMaterial(box: IPrecipitationBox): SnowMaterial {
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    ...createPrecipitationBoxUniforms(box),
    uTime: { value: 0 },
    uFlakeSize: { value: 0.07 },
    uFlutter: { value: 0.3 },
    uViewportHalfHeight: { value: 400 },
    uPixelRatio: { value: 1 },
    uColor: { value: new Color() },
    uOpacity: { value: 0 },
  } as ISnowUniforms;
  return new ShaderMaterial({
    uniforms,
    vertexShader: SNOW_VERTEX_SHADER,
    fragmentShader: SNOW_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    fog: true,
  }) as SnowMaterial;
}

/** `count` flakes at their places in the tile, each with a flutter phase. Draws nothing yet. */
export function createSnowGeometry(count: number, seed: number): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(seededUnitPositions(count, seed), 3));
  geometry.setAttribute("aPhase", new BufferAttribute(seededPhases(count, seed ^ 0x5f3759df), 1));
  geometry.setDrawRange(0, 0);
  return geometry;
}
