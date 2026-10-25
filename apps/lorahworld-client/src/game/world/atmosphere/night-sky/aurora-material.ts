// aurora-material.ts
//
// The aurora's shader, drawn on its band of the northern sky
// (aurora-band.ts): two curtains of light hanging over the horizon, each
// with a bright, wavy lower hem and fine vertical rays climbing from it,
// brighter in some stretches than others, fading upward from green
// through teal into violet fringes. The curtains fold and drift slowly
// sideways, the hems rise and fall and the rays shimmer. Faded toward the
// band's ends and the skyline, added onto the night sky, and drawn in the
// sky layer behind the world (see sky-layer.ts). The noise is a
// cheap hashed value noise, a few lookups a pixel, since the band can
// cover much of the screen.

import { AdditiveBlending, DoubleSide, ShaderMaterial } from "three";
import { SKY_DEPTH_TEST } from "../sky-layer";

const AURORA_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const AURORA_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform float uVisibility;

varying vec2 vUv;

float hashNoise(float n) {
  return fract(sin(n) * 43758.5453123);
}

float valueNoise(float x) {
  float i = floor(x);
  float f = fract(x);
  return mix(hashNoise(i), hashNoise(i + 1.0), f * f * (3.0 - 2.0 * f));
}

// One curtain: how bright it is at (u, v), and how far above its hem
vec2 curtain(float u, float v, float t, float seed, float hem) {
  float fold = u + 0.03 * sin(u * 8.0 + t * 0.21 + seed) + 0.012 * sin(u * 21.0 - t * 0.37 + seed);
  float edge = hem + 0.07 * sin(fold * 6.0 + t * 0.08 + seed)
    + 0.12 * (valueNoise(fold * 3.0 + t * 0.03 + seed) - 0.5);
  float rays = 0.5 + 0.5 * valueNoise(fold * 64.0 + t * 0.55 + seed * 3.0);
  rays *= 0.65 + 0.35 * valueNoise(fold * 13.0 - t * 0.3 + seed * 7.0);
  float stretch = 0.25 + 0.75 * valueNoise(fold * 4.0 - t * 0.06 + seed * 5.0);
  float above = v - edge;
  float body = smoothstep(-0.025, 0.01, above) * exp(-max(above, 0.0) * 5.5);
  return vec2(body * rays * stretch, above);
}

vec3 curtainColor(float above) {
  vec3 green = vec3(0.12, 1.0, 0.42);
  vec3 teal = vec3(0.08, 0.72, 0.78);
  vec3 violet = vec3(0.62, 0.24, 0.95);
  vec3 color = mix(green, teal, smoothstep(0.03, 0.16, above));
  return mix(color, violet, smoothstep(0.14, 0.36, above));
}

void main() {
  float t = uTime;
  vec2 low = curtain(vUv.x, vUv.y, t, 0.0, 0.16);
  vec2 high = curtain(vUv.x * 0.9 + 0.07, vUv.y, t * 0.8, 11.3, 0.34);
  // A violet blush along the bottom of the lower hem
  vec3 hemTint = mix(vec3(0.85, 0.45, 0.9), vec3(1.0), smoothstep(-0.02, 0.03, low.y));
  vec3 color = curtainColor(low.y) * hemTint * low.x + curtainColor(high.y) * high.x * 0.55;
  float ends = smoothstep(0.0, 0.2, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
  float skyline = smoothstep(0.0, 0.08, vUv.y);
  float breathe = 0.8 + 0.2 * sin(t * 0.13 + vUv.x * 3.0);
  color *= uVisibility * ends * skyline * breathe;
  if (max(color.r, max(color.g, color.b)) <= 0.002) {
    discard;
  }
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

export interface IAuroraMaterialUniforms {
  [uniform: string]: { value: number };
  /** Seconds, for the curtains' drift and shimmer. */
  uTime: { value: number };
  /** 0..1: how strongly the aurora shows (see `getAuroraVisibility`). */
  uVisibility: { value: number };
}

export type AuroraMaterial = ShaderMaterial & { uniforms: IAuroraMaterialUniforms };

export function createAuroraMaterial(): AuroraMaterial {
  const uniforms: IAuroraMaterialUniforms = { uTime: { value: 0 }, uVisibility: { value: 0 } };
  return new ShaderMaterial({
    uniforms,
    vertexShader: AURORA_VERTEX_SHADER,
    fragmentShader: AURORA_FRAGMENT_SHADER,
    // Seen from inside the band; in the sky layer, behind the world (see
    // sky-layer.ts), its light added onto the sky
    side: DoubleSide,
    transparent: false,
    blending: AdditiveBlending,
    depthTest: SKY_DEPTH_TEST,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as AuroraMaterial;
}
