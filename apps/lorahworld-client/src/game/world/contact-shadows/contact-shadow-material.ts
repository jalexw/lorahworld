// contact-shadow-material.ts
//
// The contact shadows' shader: every patch is one instance of a flat quad
// (`ContactShadows`), shaded as a soft round blot — a dark heart as wide as
// the body standing on it (which hides the very middle), easing out to
// nothing at the rim — by the opacity its instance carries. The patch fades
// with the scene's fog rather than being fogged (a fogged black would turn
// into a pale disc on far ground), and writes no depth: it only darkens
// what is already there.

import { Color, ShaderMaterial, UniformsLib, UniformsUtils } from "three";

/** The shadow's colour at its heart: near black, a little cool like shade is. */
export const CONTACT_SHADOW_COLOR = "#04060c" as const satisfies string;

/** The share of the patch's radius, from its rim inward, over which it eases to full dark. */
export const CONTACT_SHADOW_SOFT_SHARE = 0.6 as const satisfies number;

const VERTEX_SHADER = /* glsl */ `
#include <common>
#include <fog_pars_vertex>

attribute float aOpacity;
varying vec2 vUv;
varying float vOpacity;

void main() {
  vUv = uv;
  vOpacity = aOpacity;
  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const FRAGMENT_SHADER = /* glsl */ `
#define CONTACT_SHADOW_SOFT_SHARE ${CONTACT_SHADOW_SOFT_SHARE.toFixed(3)}
#include <common>
#include <fog_pars_fragment>

uniform vec3 uColor;
uniform float uStrength;
varying vec2 vUv;
varying float vOpacity;

void main() {
  // 1 at the middle of the quad, 0 at the circle touching its edges
  float reach = 1.0 - clamp(length(vUv - 0.5) * 2.0, 0.0, 1.0);
  // Fully dark over the inner part, then easing out
  float shade = smoothstep(0.0, CONTACT_SHADOW_SOFT_SHARE, reach);
  float alpha = shade * vOpacity * uStrength;
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    alpha *= 1.0 - fogFactor;
  #endif
  gl_FragColor = vec4(uColor, alpha);
  #include <colorspace_fragment>
}
`;

export interface IContactShadowUniforms {
  [uniform: string]: { value: unknown };
  uColor: { value: Color };
  /** How dark the shadows are overall, in [0, 1] (see `contact-shadow-strength.ts`). */
  uStrength: { value: number };
}

export type ContactShadowMaterial = ShaderMaterial & { uniforms: IContactShadowUniforms };

export function createContactShadowMaterial(): ContactShadowMaterial {
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      uColor: { value: new Color(CONTACT_SHADOW_COLOR) },
      uStrength: { value: 0 },
    },
  ]) as IContactShadowUniforms;
  return new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    // Drawn a hair over the ground, and pulled toward the camera besides
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    fog: true,
    toneMapped: false,
  }) as ContactShadowMaterial;
}
