// shooting-star-material.ts
//
// The shooting stars' shader: each streak (shooting-star-streaks.ts) glows
// brightest at its white-hot head and fades along its cooler blue trail
// and softly at its edges, added onto the night sky. Like the stars it
// fades out toward the horizon, and it is drawn in the sky layer behind
// the world (see sky-layer.ts) with additive blending.

import { AdditiveBlending, ShaderMaterial } from "three";
import { SKY_DEPTH_TEST } from "../sky-layer";

const SHOOTING_STAR_VERTEX_SHADER = /* glsl */ `
attribute float streakAlong;
attribute float streakAcross;
attribute float streakBrightness;

uniform float uVisibility;

varying float vAlong;
varying float vAcross;
varying float vAlpha;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  float height = normalize(worldPosition.xyz - cameraPosition).y;
  vAlpha = uVisibility * streakBrightness * smoothstep(0.0, 0.12, height);
  vAlong = streakAlong;
  vAcross = streakAcross;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const SHOOTING_STAR_FRAGMENT_SHADER = /* glsl */ `
varying float vAlong;
varying float vAcross;
varying float vAlpha;

void main() {
  float edge = 1.0 - vAcross * vAcross;
  float head = smoothstep(0.78, 1.0, vAlong);
  float trail = vAlong * vAlong;
  float alpha = vAlpha * edge * (0.75 * trail + 0.9 * head);
  if (alpha <= 0.002) {
    discard;
  }
  vec3 color = mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.98, 0.9), head);
  gl_FragColor = vec4(color, min(alpha, 1.0));
  #include <colorspace_fragment>
}
`;

export interface IShootingStarMaterialUniforms {
  [uniform: string]: { value: number };
  /** 0..1: how strongly shooting stars show tonight (see `getShootingStarVisibility`). */
  uVisibility: { value: number };
}

export type ShootingStarMaterial = ShaderMaterial & { uniforms: IShootingStarMaterialUniforms };

export function createShootingStarMaterial(): ShootingStarMaterial {
  const uniforms: IShootingStarMaterialUniforms = { uVisibility: { value: 0 } };
  return new ShaderMaterial({
    uniforms,
    vertexShader: SHOOTING_STAR_VERTEX_SHADER,
    fragmentShader: SHOOTING_STAR_FRAGMENT_SHADER,
    // In the sky layer, behind the world (see sky-layer.ts)
    transparent: false,
    blending: AdditiveBlending,
    depthTest: SKY_DEPTH_TEST,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as ShootingStarMaterial;
}
