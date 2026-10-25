// moon-material.ts
//
// The moon disc's shader. The disc is a camera-facing square on the sky
// sphere carrying the pixel-art moon (textures/moon-sprite.ts); per texel
// it works out how the ball's surface there faces the sun (the sum in
// `moon-shading.ts`, on the texel's centre so the terminator steps across
// the disc a whole pixel at a time) and draws the lit part in the moon's
// tint and the unlit part as the sky behind it with a faint earthshine —
// solid enough to hide the stars, too close to the sky to see. Drawn in
// the sky layer behind the world (see sky-layer.ts) with ordinary
// alpha blending through CustomBlending.

import {
  Color,
  CustomBlending,
  ShaderMaterial,
  Vector3,
  type Texture,
} from "three";
import { MOON_DISC_SPRITE_SIZE } from "@/game/world/textures/moon-sprite";
import { MOON_TERMINATOR_SOFTNESS } from "./moon-shading";
import { SKY_DEPTH_TEST } from "../sky-layer";

const MOON_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const MOON_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uSunLocal;
uniform vec3 uLitTint;
uniform vec3 uDarkColor;
uniform float uEarthshine;
uniform float uOpacity;
uniform float uDarkOpacity;

varying vec2 vUv;

const float CELLS = ${MOON_DISC_SPRITE_SIZE.toFixed(1)};
const float SOFTNESS = ${MOON_TERMINATOR_SOFTNESS.toFixed(4)};

void main() {
  vec4 texel = texture2D(uMap, vUv);
  if (texel.a < 0.5) {
    discard;
  }
  // The texel's centre on the disc, in [-1, 1], and the ball's surface there
  vec2 cell = (floor(vUv * CELLS) + 0.5) / CELLS * 2.0 - 1.0;
  vec3 surface = vec3(cell, sqrt(max(0.0, 1.0 - dot(cell, cell))));
  float lit = smoothstep(-SOFTNESS, SOFTNESS, dot(surface, uSunLocal));
  vec3 color = mix(uDarkColor + texel.rgb * uEarthshine, texel.rgb * uLitTint, lit);
  float alpha = mix(uDarkOpacity, uOpacity, lit);
  if (alpha <= 0.002) {
    discard;
  }
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`;

export interface IMoonMaterialUniforms {
  [uniform: string]: { value: unknown };
  /** The moon's pixel-art disc. */
  uMap: { value: Texture | null };
  /** The sun's direction in the disc's frame (x right, y up, z toward the viewer). */
  uSunLocal: { value: Vector3 };
  /** The lit part's tint (linear): silver, amber near the horizon, red on a blood moon. */
  uLitTint: { value: Color };
  /** The sky behind the moon (linear), which the unlit part is filled with. */
  uDarkColor: { value: Color };
  /** How much of the disc's own pattern shows in the unlit part. */
  uEarthshine: { value: number };
  /** The lit part's opacity, and the unlit part's. */
  uOpacity: { value: number };
  uDarkOpacity: { value: number };
}

export type MoonMaterial = ShaderMaterial & { uniforms: IMoonMaterialUniforms };

export function createMoonMaterial(map: Texture): MoonMaterial {
  const uniforms: IMoonMaterialUniforms = {
    uMap: { value: map },
    uSunLocal: { value: new Vector3(0, 0, 1) },
    uLitTint: { value: new Color(1, 1, 1) },
    uDarkColor: { value: new Color(0, 0, 0) },
    uEarthshine: { value: 0 },
    uOpacity: { value: 0 },
    uDarkOpacity: { value: 0 },
  };
  return new ShaderMaterial({
    uniforms,
    vertexShader: MOON_VERTEX_SHADER,
    fragmentShader: MOON_FRAGMENT_SHADER,
    // In the sky layer, behind the world (see sky-layer.ts);
    // CustomBlending with three's default factors is ordinary alpha blending
    transparent: false,
    blending: CustomBlending,
    depthTest: SKY_DEPTH_TEST,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as MoonMaterial;
}
