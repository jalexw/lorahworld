// life-points-material.ts
//
// The one shader every point-sprite effect of the ambient life draws with:
// each point a camera-facing pixel sprite sized in world units (so it
// shrinks with distance), tinted and faded by its own colour, fogged like
// the world — added onto the scene for the things that shine (fireflies,
// embers, dust: the fog fades them out rather than lighting them up) or
// blended over it for smoke (the fog greys it like any surface). Unlit:
// the effects shade their colours by the atmosphere themselves. Two
// programs in all (additive and blended), compiled by the shader warm-up
// with the rest of the scene since the effects are always mounted.

import {
  AdditiveBlending,
  NormalBlending,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  type IUniform,
  type Texture,
} from "three";
import { createPixelTexture } from "@/game/world/textures/texture-factory";
import type { IPixelImage } from "@/game/world/textures/pixel-textures";
import { LIFE_POINT_COLOR_ATTRIBUTE, LIFE_POINT_SIZE_ATTRIBUTE } from "./life-points-buffer";

const LIFE_POINTS_VERTEX_SHADER = /* glsl */ `
attribute vec4 ${LIFE_POINT_COLOR_ATTRIBUTE};
attribute float ${LIFE_POINT_SIZE_ATTRIBUTE};

uniform float uPointScale;
uniform float uMinPixels;
uniform float uMaxPixels;

varying vec4 vColor;

#include <fog_pars_vertex>

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float pixels = ${LIFE_POINT_SIZE_ATTRIBUTE} * projectionMatrix[1][1] * uPointScale / max(0.001, -mvPosition.z);
  vColor = ${LIFE_POINT_COLOR_ATTRIBUTE};
  // A speck smaller than the floor is drawn at the floor, dimmer, rather
  // than flickering in and out between whole pixels
  if (pixels < uMinPixels) {
    vColor.a *= pixels / uMinPixels;
    pixels = uMinPixels;
  }
  gl_PointSize = min(pixels, uMaxPixels);
  #include <fog_vertex>
}
`;

const LIFE_POINTS_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;

varying vec4 vColor;

#include <fog_pars_fragment>

void main() {
  vec4 texel = texture2D(uMap, vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y));
  float alpha = texel.a * vColor.a;
  if (alpha < 0.004) {
    discard;
  }
  gl_FragColor = vec4(texel.rgb * vColor.rgb, alpha);
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    #ifdef LIFE_ADDITIVE
      gl_FragColor.a *= 1.0 - fogFactor;
    #else
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
    #endif
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export interface ILifePointsUniforms {
  [uniform: string]: IUniform;
  uMap: IUniform<Texture | null>;
  /** Half the drawing buffer's height in pixels: a size in world units becomes pixels by it. */
  uPointScale: IUniform<number>;
  uMinPixels: IUniform<number>;
  uMaxPixels: IUniform<number>;
}

export type LifePointsMaterial = ShaderMaterial & { uniforms: ILifePointsUniforms };

export interface ILifePointsMaterialOptions {
  /** The point sprite (white, tinted by each point's colour). */
  sprite: IPixelImage;
  /** Added onto the scene (glows) or blended over it (smoke). */
  additive: boolean;
  /** Smallest and largest a point is drawn, in pixels. */
  min_pixels?: number;
  max_pixels?: number;
}

export function createLifePointsMaterial({
  sprite,
  additive,
  min_pixels = 1.5,
  max_pixels = 256,
}: ILifePointsMaterialOptions): LifePointsMaterial {
  const uniforms: ILifePointsUniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    // Set after cloning: a cloned uniform would clone the texture too
    uMap: { value: createPixelTexture(sprite, { wrap: "clamp", mipmaps: false }) },
    uPointScale: { value: 540 },
    uMinPixels: { value: min_pixels },
    uMaxPixels: { value: max_pixels },
  };
  return new ShaderMaterial({
    uniforms,
    vertexShader: LIFE_POINTS_VERTEX_SHADER,
    fragmentShader: LIFE_POINTS_FRAGMENT_SHADER,
    defines: additive ? { LIFE_ADDITIVE: "" } : {},
    transparent: true,
    blending: additive ? AdditiveBlending : NormalBlending,
    depthWrite: false,
    fog: true,
  }) as LifePointsMaterial;
}

/** Keep a points material's pixel scale in step with the canvas (call each frame it draws). */
export function updateLifePointScale(material: LifePointsMaterial, drawing_buffer_height: number): void {
  material.uniforms.uPointScale.value = drawing_buffer_height * 0.5;
}

export function disposeLifePointsMaterial(material: LifePointsMaterial): void {
  material.uniforms.uMap.value?.dispose();
  material.dispose();
}
