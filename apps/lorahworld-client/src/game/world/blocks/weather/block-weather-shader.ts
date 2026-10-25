// block-weather-shader.ts
//
// The weather on the blocks, as a patch to their `MeshStandardMaterial`s
// applied once, when the material is made (`createBlockMaterial`):
//
//   - wind sway (vertex): each vertex moves by its shape's sway weight
//     (`block-sway-weights.ts`, 0 at a plant's base) times its material's
//     lean and flutter (`block-weather-profile.ts`): leaning downwind
//     harder as a gust rolls through, fluttering on top — barely at all in
//     still air. The beat is phased by where the plant stands (or, for leaf
//     cubes, where each vertex is), so neighbours never move in lockstep.
//     The offset is worked out in world space and turned back into the
//     instance's own space, so the instance's yaw and scale never skew it;
//   - wetness (fragment): the colour darkens and the surface turns glossy
//     as the world soaks up rain — tops most, sides less, undersides hardly.
//
// Both act on instanced meshes only (the world's blocks); a held or
// dropped miniature is left as it is. Every patched material compiles the
// same code under one program cache key — what differs between them is
// uniforms only — so the shader warm-up's materials and the world's share
// programs, and nothing is toggled mid-game. The shared uniforms
// (`block-weather-uniforms.ts`) are written once a frame.

import { Vector4, type Material, type WebGLProgramParametersWithUniforms } from "three";
import type { IBlockWeatherProfile } from "./block-weather-profile";
import { blockWeatherUniforms, type IBlockWeatherUniforms } from "./block-weather-uniforms";
import { BLOCK_SWAY_ATTRIBUTE } from "./block-sway-weights";

/** The program cache key every patched block material shares. */
export const BLOCK_WEATHER_PROGRAM_KEY = "lorahworld:block-weather:1" as const satisfies string;

/** How much a soaked block's colour darkens, and the roughness it glosses to. */
export const WET_BLOCK_DARKENING = 0.3 as const satisfies number;
export const WET_BLOCK_ROUGHNESS = 0.35 as const satisfies number;

function glslFloat(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`;
}

const VERTEX_PARS = /* glsl */ `
uniform vec4 uBlockWind;
uniform float uBlockWetness;
uniform vec4 uBlockSway;
uniform float uBlockWetResponse;
attribute float ${BLOCK_SWAY_ATTRIBUTE};
varying float vBlockWet;
`;

const VERTEX_WEATHER = /* glsl */ `
vBlockWet = 0.0;
#ifdef USE_INSTANCING
{
  mat4 blockWorld = modelMatrix * instanceMatrix;
  mat3 blockBasis = mat3(blockWorld);
  vec3 blockUp = normalize(blockBasis * objectNormal);
  vBlockWet = uBlockWetness * uBlockWetResponse * clamp(0.55 + 0.45 * blockUp.y, 0.1, 1.0);
  float blockSway = ${BLOCK_SWAY_ATTRIBUTE};
  if (blockSway * (uBlockSway.x + uBlockSway.y) > 0.0) {
    vec2 blockAt = mix(blockWorld[3].xz, (blockWorld * vec4(transformed, 1.0)).xz, uBlockSway.w);
    vec2 windDir = uBlockWind.xy;
    vec2 windAcross = vec2(-windDir.y, windDir.x);
    float windForce = uBlockWind.z;
    float windTime = uBlockWind.w;
    float beat = windTime * uBlockSway.z + dot(blockAt, vec2(2.1, 1.3))
      + 3.0 * sin(dot(blockAt, vec2(0.37, -0.53)));
    float roll = 0.5 + 0.5 * sin(dot(blockAt, windDir) * 0.45 - windTime * (1.1 + 1.6 * windForce));
    float lean = uBlockSway.x * windForce * (0.6 + 0.4 * roll);
    float flutter = uBlockSway.y * (0.12 + 0.88 * windForce);
    vec2 push = windDir * (lean + flutter * sin(beat))
      + windAcross * (0.6 * flutter * sin(1.37 * beat + 1.7));
    // World offset into the instance's space: its basis is a turn times a uniform scale
    vec3 blockOffset = vec3(push.x, 0.0, push.y) * blockSway;
    transformed += transpose(blockBasis) * blockOffset / dot(blockBasis[0], blockBasis[0]);
  }
}
#endif
`;

const FRAGMENT_PARS = /* glsl */ `
varying float vBlockWet;
`;

const FRAGMENT_WET = /* glsl */ `
diffuseColor.rgb *= 1.0 - ${glslFloat(WET_BLOCK_DARKENING)} * vBlockWet;
roughnessFactor = mix(roughnessFactor, min(roughnessFactor, ${glslFloat(WET_BLOCK_ROUGHNESS)}), vBlockWet);
`;

/** The chunks the patch hooks onto, in a `MeshStandardMaterial`'s shaders. */
export const BLOCK_WEATHER_ANCHORS = {
  common: "#include <common>",
  begin_vertex: "#include <begin_vertex>",
  roughness: "#include <roughnessmap_fragment>",
} as const;

/** The block material shaders with the weather patched in (pure). */
export function patchBlockWeatherShaders(
  vertex: string,
  fragment: string,
): { vertex: string; fragment: string } {
  const { common, begin_vertex, roughness } = BLOCK_WEATHER_ANCHORS;
  return {
    vertex: vertex
      .replace(common, `${common}\n${VERTEX_PARS}`)
      .replace(begin_vertex, `${begin_vertex}\n${VERTEX_WEATHER}`),
    fragment: fragment
      .replace(common, `${common}\n${FRAGMENT_PARS}`)
      .replace(roughness, `${roughness}\n${FRAGMENT_WET}`),
  };
}

/** A material's own weather uniforms, from its profile. */
export interface IBlockWeatherMaterialUniforms {
  [uniform: string]: { value: unknown };
  /** (lean, flutter, flutter speed, phase by vertex). */
  uBlockSway: { value: Vector4 };
  uBlockWetResponse: { value: number };
}

export function blockWeatherMaterialUniforms(profile: IBlockWeatherProfile): IBlockWeatherMaterialUniforms {
  return {
    uBlockSway: {
      value: new Vector4(profile.lean, profile.flutter, profile.flutter_speed, profile.phase_by_vertex),
    },
    uBlockWetResponse: { value: profile.wet },
  };
}

/**
 * Patch a block material for the weather, once, at creation: its own
 * profile uniforms beside the shared ones, the same code and program key
 * as every other block material.
 */
export function applyBlockWeather<T extends Material>(
  material: T,
  profile: IBlockWeatherProfile,
  shared: IBlockWeatherUniforms = blockWeatherUniforms,
): T {
  const own: IBlockWeatherMaterialUniforms = blockWeatherMaterialUniforms(profile);
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms): void => {
    Object.assign(shader.uniforms, shared, own);
    const patched = patchBlockWeatherShaders(shader.vertexShader, shader.fragmentShader);
    shader.vertexShader = patched.vertex;
    shader.fragmentShader = patched.fragment;
  };
  material.customProgramCacheKey = (): string => BLOCK_WEATHER_PROGRAM_KEY;
  material.userData.blockWeather = own;
  return material;
}
