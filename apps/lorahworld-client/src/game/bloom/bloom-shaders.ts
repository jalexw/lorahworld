// bloom-shaders.ts
//
// The bloom's four small shaders, each drawn over a whole target with one
// triangle (`BloomPipeline.ts`). They work on colours as the screen shows
// them (the frame is copied after tone mapping and encoding), so nothing
// here converts colour spaces:
//
// - prefilter: keeps what is brighter than the threshold (eased in over a
//   soft knee, judged by the brightest channel so a saturated flame or
//   spell glows as readily as a white lamp) while halving the frame;
// - downsample / upsample: the "dual filter" blur — five taps down, eight
//   up — which is wide and smooth for very few texture reads;
// - composite: the blurred glow, added onto the frame.

import {
  AdditiveBlending,
  NoBlending,
  NormalBlending,
  ShaderMaterial,
  Vector2,
  type Blending,
  type Texture,
} from "three";

const VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const PREFILTER_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;

vec3 bright(vec3 color) {
  float level = max(color.r, max(color.g, color.b));
  float soft = clamp(level - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  return color * max(soft, level - uThreshold) / max(level, 1e-4);
}

void main() {
  // Four bilinear taps: each pixel of the half-size target averages 4 × 4 of the frame
  vec3 sum = bright(texture2D(tSource, vUv + uTexel * vec2(-1.0, -1.0)).rgb);
  sum += bright(texture2D(tSource, vUv + uTexel * vec2(1.0, -1.0)).rgb);
  sum += bright(texture2D(tSource, vUv + uTexel * vec2(-1.0, 1.0)).rgb);
  sum += bright(texture2D(tSource, vUv + uTexel * vec2(1.0, 1.0)).rgb);
  gl_FragColor = vec4(sum * 0.25, 1.0);
}
`;

const DOWNSAMPLE_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform vec2 uTexel;
varying vec2 vUv;

void main() {
  vec3 sum = texture2D(tSource, vUv).rgb * 4.0;
  sum += texture2D(tSource, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  sum += texture2D(tSource, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  sum += texture2D(tSource, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  sum += texture2D(tSource, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(sum / 8.0, 1.0);
}
`;

// The eight-tap tent both the upsample and the composite read the level beneath with
const TENT = /* glsl */ `
vec3 tent(sampler2D source, vec2 uv, vec2 texel) {
  vec3 sum = texture2D(source, uv + texel * vec2(-2.0, 0.0)).rgb;
  sum += texture2D(source, uv + texel * vec2(2.0, 0.0)).rgb;
  sum += texture2D(source, uv + texel * vec2(0.0, -2.0)).rgb;
  sum += texture2D(source, uv + texel * vec2(0.0, 2.0)).rgb;
  sum += texture2D(source, uv + texel * vec2(-1.0, 1.0)).rgb * 2.0;
  sum += texture2D(source, uv + texel * vec2(1.0, 1.0)).rgb * 2.0;
  sum += texture2D(source, uv + texel * vec2(-1.0, -1.0)).rgb * 2.0;
  sum += texture2D(source, uv + texel * vec2(1.0, -1.0)).rgb * 2.0;
  return sum / 12.0;
}
`;

const UPSAMPLE_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uAmount;
varying vec2 vUv;
${TENT}
void main() {
  // Blended over the level it is drawn into: uAmount of this, the rest of that
  gl_FragColor = vec4(tent(tSource, vUv, uTexel * 0.5), uAmount);
}
`;

const COMPOSITE_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uAmount;
varying vec2 vUv;
${TENT}
void main() {
  gl_FragColor = vec4(tent(tSource, vUv, uTexel * 0.5) * uAmount, 1.0);
}
`;

export interface IBloomPassUniforms {
  [uniform: string]: { value: unknown };
  tSource: { value: Texture | null };
  /** The size of one texel of the source, in UV. */
  uTexel: { value: Vector2 };
}

export type BloomPassMaterial<Extra extends object = object> = ShaderMaterial & {
  uniforms: IBloomPassUniforms & Extra;
};

function createPassMaterial<Extra extends Record<string, { value: number }>>(
  fragmentShader: string,
  blending: Blending,
  extra: Extra,
): BloomPassMaterial<Extra> {
  return new ShaderMaterial({
    uniforms: { tSource: { value: null }, uTexel: { value: new Vector2(1, 1) }, ...extra },
    vertexShader: VERTEX_SHADER,
    fragmentShader,
    blending,
    // Only a blended pass needs the see-through path
    transparent: blending === NormalBlending,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as BloomPassMaterial<Extra>;
}

export function createBloomPrefilterMaterial(): BloomPassMaterial<{
  uThreshold: { value: number };
  uKnee: { value: number };
}> {
  return createPassMaterial(PREFILTER_FRAGMENT, NoBlending, { uThreshold: { value: 1 }, uKnee: { value: 0.1 } });
}

export function createBloomDownsampleMaterial(): BloomPassMaterial {
  return createPassMaterial(DOWNSAMPLE_FRAGMENT, NoBlending, {});
}

/** Drawn into a level, blending `uAmount` of the wider blur beneath over it. */
export function createBloomUpsampleMaterial(): BloomPassMaterial<{ uAmount: { value: number } }> {
  return createPassMaterial(UPSAMPLE_FRAGMENT, NormalBlending, { uAmount: { value: 0.5 } });
}

/** Drawn onto the frame, adding `uAmount` of the glow. */
export function createBloomCompositeMaterial(): BloomPassMaterial<{ uAmount: { value: number } }> {
  return createPassMaterial(COMPOSITE_FRAGMENT, AdditiveBlending, { uAmount: { value: 1 } });
}
