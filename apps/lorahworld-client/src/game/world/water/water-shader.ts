// water-shader.ts
//
// The WebGL material open water is drawn with. Everything about how it
// looks is worked out per pixel from how deep the water stands there
// (a vertex attribute, interpolated) and the world position:
//
// - colour: bright turquoise over the shallows deepening to dark blue over
//   the depths, and more see-through where it is shallow, so the sand of
//   the bed shows through near the shore;
// - waves: the surface rises and falls with the swell (`water-waves.ts`),
//   which dies down in the shallows; the swell's slope tilts the normal, so
//   the sun glints off the crests and the sky is mirrored at grazing angles;
// - surf: a band of foam along the waterline, breaking and drawing back
//   with the waves; ripples: rings of foam spreading from wherever a body
//   broke the surface (`water-ripples.ts`), and while it rains the little
//   rings of the raindrops (`rain-rings.ts`);
// - pixel art: the patterns are laid out on the game's 16-texel-per-block
//   grid, so the water reads as the same pixel art as the terrain.
//
// It lights itself from the scene's current lighting (`scene-lighting.ts`)
// the way three.js lights the terrain, and takes the scene's fog.

import { Color, ShaderMaterial, UniformsLib, UniformsUtils, Vector3 } from "three";
import { MAX_WATER_RIPPLES, WATER_RIPPLE_LIFETIME_SECONDS, WATER_RIPPLE_SPEED } from "./water-ripples";
import { WAVE_FULL_DEPTH, waterWavesGlsl } from "./water-waves";
import { rainRingsGlsl } from "./rain-rings";
import { PIXELS_PER_WORLD_UNIT } from "../textures/pixel-textures";

/** Water colour over the shallows and over the depths (sRGB). */
export const WATER_SHALLOW_COLOR = "#3fd0c9";
export const WATER_DEEP_COLOR = "#0d3a78";
export const WATER_FOAM_COLOR = "#f2fbff";

/** How deep the water must be to show its full deep colour and opacity. */
export const WATER_DEEP_COLOR_DEPTH = 3 as const satisfies number;

function glslFloat(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`;
}

const VERTEX_SHADER = /* glsl */ `
#include <common>
#include <fog_pars_vertex>

attribute float aDepth;
uniform float uTime;
varying float vDepth;
varying vec3 vWorld;

${waterWavesGlsl()}

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  float swell = clamp(aDepth / ${glslFloat(WAVE_FULL_DEPTH)}, 0.0, 1.0);
  world.y += waveHeight(world.xz, uTime) * swell;
  vDepth = aDepth;
  vWorld = world.xyz;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const FRAGMENT_SHADER = /* glsl */ `
#include <common>
#include <fog_pars_fragment>

#define MAX_RIPPLES ${MAX_WATER_RIPPLES}

uniform float uTime;
uniform vec3 uShallowColor;
uniform vec3 uDeepColor;
uniform vec3 uFoamColor;
uniform vec3 uSkyColor;
uniform vec3 uLightDirection;
uniform float uAmbient;
uniform float uDirectional;
uniform vec4 uRipples[MAX_RIPPLES];
uniform float uRain;
varying float vDepth;
varying vec3 vWorld;

${waterWavesGlsl()}
${rainRingsGlsl()}

float cellNoise(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

// How much foam the ripples lay at p: thin rings spreading out and fading
float rippleFoam(vec2 p) {
  float foam = 0.0;
  for (int i = 0; i < MAX_RIPPLES; i++) {
    vec4 ripple = uRipples[i];
    if (ripple.w <= 0.0) {
      continue;
    }
    float age = uTime - ripple.z;
    if (age < 0.0 || age > ${glslFloat(WATER_RIPPLE_LIFETIME_SECONDS)}) {
      continue;
    }
    float radius = 0.15 + age * ${glslFloat(WATER_RIPPLE_SPEED)};
    float ring = 1.0 - smoothstep(0.0, 0.07, abs(distance(p, ripple.xy) - radius));
    foam += ring * ripple.w * (1.0 - age / ${glslFloat(WATER_RIPPLE_LIFETIME_SECONDS)});
  }
  return foam;
}

void main() {
  // Snap the patterns to the texel grid every block is drawn on
  vec2 texel = (floor(vWorld.xz * ${glslFloat(PIXELS_PER_WORLD_UNIT)}) + 0.5) / ${glslFloat(PIXELS_PER_WORLD_UNIT)};
  float depth = max(vDepth, 0.0);
  float deep = smoothstep(0.0, ${glslFloat(WATER_DEEP_COLOR_DEPTH)}, depth);
  vec3 base = mix(uShallowColor, uDeepColor, deep);

  float swell = clamp(depth / ${glslFloat(WAVE_FULL_DEPTH)}, 0.0, 1.0);
  vec2 slope = waveSlope(texel, uTime) * swell * 2.5;
  vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 toCamera = normalize(cameraPosition - vWorld);

  // Lit like the terrain beside it (three.js's physical lights: / PI)
  float diffuse = max(dot(normal, uLightDirection), 0.0);
  vec3 color = base * (uAmbient + uDirectional * diffuse) * RECIPROCAL_PI * 2.2;
  // The sky mirrored at grazing angles
  float fresnel = pow(1.0 - max(dot(toCamera, normal), 0.0), 4.0);
  color = mix(color, uSkyColor * (0.35 + 0.65 * min(uAmbient + uDirectional, 1.0)), fresnel * 0.55);
  // The sun glinting off the crests: a soft sheen, and sparkles twinkling
  // in quarter-block cells where it is brightest
  vec3 halfway = normalize(uLightDirection + toCamera);
  float glint = pow(max(dot(normal, halfway), 0.0), 220.0) * uDirectional;
  float twinkle = step(0.86, cellNoise(floor(texel * 4.0) + floor(uTime * 2.5)));
  color += vec3(glint * 0.25 + step(0.25, glint) * twinkle * 0.6);

  // Surf breaking along the waterline, solid foam in whole texels, and the
  // rings of the ripples, fainter, over it
  float shore = 1.0 - smoothstep(0.0, 0.4, depth);
  float breaking = step(0.6, fract(depth * 3.0 - uTime * 0.5 + cellNoise(floor(texel * 4.0)) * 0.25));
  float foam = clamp(shore * (0.35 + 0.65 * breaking), 0.0, 1.0);
  foam *= step(0.3, foam);
  foam = max(foam, step(0.35, rippleFoam(texel)) * 0.55);
  foam = max(foam, rainRingFoam(texel, uTime, uRain, cameraPosition) * 0.45);
  vec3 foamLit = uFoamColor * (uAmbient + uDirectional * 0.8) * RECIPROCAL_PI * 2.2;
  color = mix(color, foamLit, foam);

  float alpha = mix(0.55, 0.92, deep);
  alpha = max(alpha, foam * 0.95);
  // The very edge of the water fades into the sand rather than cutting it
  alpha *= smoothstep(-0.03, 0.05, vDepth);

  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

export interface IWaterUniforms {
  [uniform: string]: { value: unknown };
  uTime: { value: number };
  uShallowColor: { value: Color };
  uDeepColor: { value: Color };
  uFoamColor: { value: Color };
  uSkyColor: { value: Color };
  uLightDirection: { value: Vector3 };
  uAmbient: { value: number };
  uDirectional: { value: number };
  uRipples: { value: Float32Array };
  /** The chance a rain ring cell rings per cycle (`rainRingDensity`), 0 when dry. */
  uRain: { value: number };
}

/**
 * The water material. One is shared by every water mesh: its uniforms —
 * the clock, the lighting, the ripples — are updated once a frame.
 */
export function createWaterMaterial(): ShaderMaterial & { uniforms: IWaterUniforms } {
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      uTime: { value: 0 },
      uShallowColor: { value: new Color(WATER_SHALLOW_COLOR) },
      uDeepColor: { value: new Color(WATER_DEEP_COLOR) },
      uFoamColor: { value: new Color(WATER_FOAM_COLOR) },
      uSkyColor: { value: new Color("#87CEEB") },
      uLightDirection: { value: new Vector3(0, 1, 0) },
      uAmbient: { value: 0.8 },
      uDirectional: { value: 1 },
      uRain: { value: 0 },
    },
  ]) as IWaterUniforms;
  // UniformsUtils.merge clones values; the ripple array is set afterwards so
  // it stays the one Float32Array the effects write into
  uniforms.uRipples = { value: new Float32Array(MAX_WATER_RIPPLES * 4) };
  return new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    fog: true,
  }) as ShaderMaterial & { uniforms: IWaterUniforms };
}

/** The shader sources, for tests. */
export const WATER_SHADER_SOURCES = { vertex: VERTEX_SHADER, fragment: FRAGMENT_SHADER } as const;
