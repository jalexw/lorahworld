// lightning-bolt-material.ts
//
// A lightning bolt's shader: a white-hot core down the middle of each quad,
// crisp-edged like the game's pixel art, inside a white-violet glow stepped
// in bands out to the edges, all added onto whatever is behind it and
// scaled by the strike's flicker (`uIntensity`). Drawn in the world —
// depth-tested, so the hills in front of a strike hide its foot — but never
// fogged: a bolt is bright enough to be seen through the murk.

import { Color, CustomBlending, DoubleSide, OneFactor, ShaderMaterial, ZeroFactor } from "three";

const BOLT_VERTEX_SHADER = /* glsl */ `
attribute float aAcross;
attribute float aWeight;
varying float vAcross;
varying float vWeight;

void main() {
  vAcross = aAcross;
  vWeight = aWeight;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BOLT_FRAGMENT_SHADER = /* glsl */ `
uniform float uIntensity;
uniform vec3 uCoreColor;
uniform vec3 uGlowColor;
varying float vAcross;
varying float vWeight;

void main() {
  float across = abs(vAcross);
  float core = 1.0 - step(0.3, across);
  // The glow in three bands, brightest by the core
  float glow = floor((1.0 - across) * 3.0 + 0.5) / 3.0;
  vec3 color = (uCoreColor * core + uGlowColor * glow * 0.6) * uIntensity * vWeight;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

export interface ILightningBoltUniforms {
  [uniform: string]: { value: unknown };
  /** The strike's brightness this instant (its flicker times its brightness). */
  uIntensity: { value: number };
  uCoreColor: { value: Color };
  uGlowColor: { value: Color };
}

export type LightningBoltMaterial = ShaderMaterial & { uniforms: ILightningBoltUniforms };

export const LIGHTNING_CORE_COLOR = "#ffffff" as const satisfies string;
export const LIGHTNING_GLOW_COLOR = "#b9a6ff" as const satisfies string;

export function createLightningBoltMaterial(): LightningBoltMaterial {
  const uniforms: ILightningBoltUniforms = {
    uIntensity: { value: 0 },
    uCoreColor: { value: new Color(LIGHTNING_CORE_COLOR) },
    uGlowColor: { value: new Color(LIGHTNING_GLOW_COLOR) },
  };
  return new ShaderMaterial({
    uniforms,
    vertexShader: BOLT_VERTEX_SHADER,
    fragmentShader: BOLT_FRAGMENT_SHADER,
    // Added onto the scene (leaving the frame's alpha be), after the world
    side: DoubleSide,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    depthTest: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as LightningBoltMaterial;
}
