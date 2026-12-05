// lens-flare-material.ts
//
// The lens flare's shader: every element is one instance of a quad drawn
// straight onto the screen — no depth, added onto the view. The vertex
// shader finds where the sun is on the screen from the camera the frame is
// drawn with and puts each element at its share of the way along the line
// from there through the middle of the view (`aAlong`), sized as a share of
// the view's height; the fragment shader samples the element's sprite from
// the atlas (`textures/lens-flare-sprites.ts`) and tints it.

import { AdditiveBlending, ShaderMaterial, Vector3, type Texture } from "three";
import { LENS_FLARE_SPRITES } from "@/game/world/textures/lens-flare-sprites";

const VERTEX_SHADER = /* glsl */ `
uniform vec3 uSunDirection;
uniform float uAspect;

attribute float aAlong;
attribute float aSize;
attribute float aSprite;
attribute vec3 aColor;
attribute float aOpacity;

varying vec2 vUv;
varying vec4 vTint;

void main() {
  vUv = vec2((uv.x + aSprite) / ${LENS_FLARE_SPRITES.length}.0, uv.y);
  vTint = vec4(aColor, aOpacity);
  // The sun is a direction, not a place: w = 0 leaves the camera's position out
  vec4 clip = projectionMatrix * viewMatrix * vec4(uSunDirection, 0.0);
  // Behind the camera it has no place on the screen: off it
  vec2 sun = clip.w > 1e-4 ? clip.xy / clip.w : vec2(8.0);
  vec2 halfSize = vec2(aSize / max(uAspect, 1e-4), aSize);
  gl_Position = vec4(sun * aAlong + position.xy * halfSize, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uTint;

varying vec2 vUv;
varying vec4 vTint;

void main() {
  vec4 texel = texture2D(uAtlas, vUv);
  gl_FragColor = vec4(texel.rgb * vTint.rgb * uTint, texel.a * vTint.a);
  #include <colorspace_fragment>
}
`;

export interface ILensFlareUniforms {
  [uniform: string]: { value: unknown };
  uAtlas: { value: Texture };
  /** Unit vector toward the sun, in world space. */
  uSunDirection: { value: Vector3 };
  /** The view's width over its height. */
  uAspect: { value: number };
  /** The sun's own tint (white overhead, orange low), linear. */
  uTint: { value: Vector3 };
}

export type LensFlareMaterial = ShaderMaterial & { uniforms: ILensFlareUniforms };

export function createLensFlareMaterial(atlas: Texture): LensFlareMaterial {
  const uniforms: ILensFlareUniforms = {
    uAtlas: { value: atlas },
    uSunDirection: { value: new Vector3(0, 1, 0) },
    uAspect: { value: 1 },
    uTint: { value: new Vector3(1, 1, 1) },
  };
  return new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    // In the see-through pass, after the world and the sky, over everything
    transparent: true,
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as LensFlareMaterial;
}
