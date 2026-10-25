// star-material.ts
//
// The stars' shader and geometry. Each star is one square point a whole
// number of screen pixels across (crisp, like the game's pixel art), added
// onto the night sky at its own brightness and tint, twinkling gently out of
// step with its neighbours, and fading out as it sinks toward the horizon —
// the star sphere turns through the night, so stars below the horizon have to
// stay hidden even where no terrain covers them.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ShaderMaterial,
} from "three";
import type { IStarField } from "./star-field";
import { SKY_DEPTH_TEST } from "./sky-layer";

const STAR_VERTEX_SHADER = /* glsl */ `
attribute float starSize;
attribute float starBrightness;
attribute vec3 starTint;
attribute float twinkleOffset;

uniform float uVisibility;
uniform float uTime;
uniform float uPixelRatio;

varying vec3 vTint;
varying float vAlpha;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  // The sine of the star's elevation as seen from the camera
  float height = normalize(worldPosition.xyz - cameraPosition).y;
  float horizonFade = smoothstep(0.0, 0.15, height);
  float twinkle = 0.85 + 0.15 * sin(uTime * (1.2 + 1.6 * starBrightness) + twinkleOffset);
  vAlpha = uVisibility * starBrightness * horizonFade * twinkle;
  vTint = starTint;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
  gl_PointSize = starSize * uPixelRatio;
}
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
varying vec3 vTint;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.002) {
    discard;
  }
  gl_FragColor = vec4(vTint, vAlpha);
  #include <colorspace_fragment>
}
`;

export interface IStarMaterialUniforms {
  [uniform: string]: { value: number };
  /** 0..1: how strongly the stars show (the atmosphere's eased star visibility). */
  uVisibility: { value: number };
  /** Seconds, for the twinkle. */
  uTime: { value: number };
  /** The renderer's device pixel ratio, so a 1px star is one CSS pixel. */
  uPixelRatio: { value: number };
}

export type StarMaterial = ShaderMaterial & { uniforms: IStarMaterialUniforms };

export function createStarMaterial(): StarMaterial {
  const uniforms: IStarMaterialUniforms = {
    uVisibility: { value: 0 },
    uTime: { value: 0 },
    uPixelRatio: { value: 1 },
  };
  return new ShaderMaterial({
    uniforms,
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    // In the sky layer, behind the world (see sky-layer.ts);
    // additive blending lights the sky behind each star rather than covering it
    transparent: false,
    blending: AdditiveBlending,
    depthTest: SKY_DEPTH_TEST,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as StarMaterial;
}

/** The star field as point geometry: unit directions plus the per-star attributes. */
export function createStarGeometry(field: IStarField): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(field.directions, 3));
  geometry.setAttribute("starSize", new BufferAttribute(field.sizes, 1));
  geometry.setAttribute("starBrightness", new BufferAttribute(field.brightness, 1));
  geometry.setAttribute("starTint", new BufferAttribute(field.tints, 3));
  geometry.setAttribute("twinkleOffset", new BufferAttribute(field.twinkle_offsets, 1));
  return geometry;
}
