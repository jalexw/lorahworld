// terrain-weather-shading.ts
//
// The weather on the terrain: cloud shadows sliding over the land, and the
// ground soaking in the rain. Every terrain material (`terrain-materials.ts`
// — sunlit surfaces, cliff faces and the ice sheet) is patched once, when it
// is created, through `onBeforeCompile`, with the same code and the same
// program cache key, so all of them still share their programs (and the
// load-time shader warm-up's terrain quads compile them all). The patch
// reads one set of uniforms shared by every terrain material
// (`terrainWeatherUniforms`), which the weather effects write once a frame
// (`atmosphere/weather/TerrainWeatherDriver.tsx`); only how readily a
// material shows the wet (`TERRAIN_WET_RESPONSE`: snow and ice not at all)
// is its own.
//
// - Cloud shadows dim the directional (sun) light alone, by day, from the
//   same cloud field the clouds overhead are drawn from, straight under them.
// - Wetness darkens the ground and lowers its roughness; on level ground it
//   pools into puddles that mirror the sky.

import { Color, Vector2, type MeshStandardMaterial, type Texture, type WebGLProgramParametersWithUniforms } from "three";
import type { TerrainType } from "@lorahworld/common/Terrain";
import {
  shadedLightsFragmentBegin,
  TERRAIN_WEATHER_FRAGMENT_PARS,
  TERRAIN_WEATHER_PUDDLE_SHEEN,
  TERRAIN_WEATHER_SUNLIGHT,
  TERRAIN_WEATHER_VERTEX,
  TERRAIN_WEATHER_VERTEX_PARS,
  TERRAIN_WEATHER_WET_ALBEDO,
  TERRAIN_WEATHER_WET_ROUGHNESS,
} from "./terrain-weather-glsl";

export interface ITerrainWeatherUniforms {
  [uniform: string]: { value: unknown };
  /** The cloud field, blended between cells (`textures/cloud-field-texture.ts`). */
  uWeatherCloudShadowMap: { value: Texture | null };
  /** Where the field's origin lies in the world (x, z), wrapped into one tile of it. */
  uWeatherCloudShadowOrigin: { value: Vector2 };
  /** World units to field texture coordinates (1 / the field's span). */
  uWeatherCloudShadowScale: { value: number };
  /** The rank under which a cell is clouded (`cloudCoverThreshold`). */
  uWeatherCloudShadowCover: { value: number };
  /** How much of the sunlight a cloud takes, in [0, 1] (0 at night and under a solid deck). */
  uWeatherCloudShadowStrength: { value: number };
  /** How wet the world is, in [0, 1] (`atmosphereFrame.wetness`). */
  uWeatherWetness: { value: number };
  /** The sky the puddles mirror (linear). */
  uWeatherWetSky: { value: Color };
}

/** The uniforms every terrain material shares (one object, written once a frame). */
export const terrainWeatherUniforms: ITerrainWeatherUniforms = {
  uWeatherCloudShadowMap: { value: null },
  uWeatherCloudShadowOrigin: { value: new Vector2() },
  uWeatherCloudShadowScale: { value: 1 },
  uWeatherCloudShadowCover: { value: 0 },
  uWeatherCloudShadowStrength: { value: 0 },
  uWeatherWetness: { value: 0 },
  uWeatherWetSky: { value: new Color() },
};

/**
 * How readily each ground shows the wet, as a multiplier on the world's
 * wetness: snow and ice not at all, sand a little more than most.
 */
export const TERRAIN_WET_RESPONSE: Readonly<Record<TerrainType, number>> = {
  GRASS: 1,
  OCEAN: 0.6,
  STONE: 1,
  SAND: 1.15,
  DIRT: 1.1,
  SNOW: 0,
  ICE: 0,
  GRAVEL: 1,
  DRY_GRASS: 0.9,
  AUTUMN_GRASS: 1,
  COBBLESTONE: 1,
};

/** The program cache key every patched terrain material shares. */
export const TERRAIN_WEATHER_PROGRAM_KEY = "terrain-weather-v1" as const satisfies string;

type ShaderSource = Pick<WebGLProgramParametersWithUniforms, "vertexShader" | "fragmentShader" | "uniforms">;

function insertAfter(source: string, anchor: string, code: string): string {
  return source.replace(anchor, `${anchor}\n${code}`);
}

function insertBefore(source: string, anchor: string, code: string): string {
  return source.replace(anchor, `${code}\n${anchor}`);
}

/**
 * Splice the weather into a standard material's shader source and give it
 * the shared uniforms plus its own wet response. Pure apart from mutating
 * the shader it is given (what `onBeforeCompile` hands over).
 */
export function patchTerrainWeatherShader(shader: ShaderSource, wet_response: number): void {
  Object.assign(shader.uniforms, terrainWeatherUniforms);
  shader.uniforms.uWeatherWetResponse = { value: wet_response };

  let vertex: string = shader.vertexShader;
  vertex = insertAfter(vertex, "#include <common>", TERRAIN_WEATHER_VERTEX_PARS);
  vertex = insertAfter(vertex, "#include <worldpos_vertex>", TERRAIN_WEATHER_VERTEX);
  shader.vertexShader = vertex;

  let fragment: string = shader.fragmentShader;
  fragment = insertAfter(fragment, "#include <common>", TERRAIN_WEATHER_FRAGMENT_PARS);
  fragment = insertAfter(fragment, "#include <map_fragment>", TERRAIN_WEATHER_WET_ALBEDO);
  fragment = insertAfter(fragment, "#include <roughnessmap_fragment>", TERRAIN_WEATHER_WET_ROUGHNESS);
  fragment = fragment.replace(
    "#include <lights_fragment_begin>",
    `${TERRAIN_WEATHER_SUNLIGHT}\n${shadedLightsFragmentBegin()}`,
  );
  fragment = insertBefore(fragment, "#include <opaque_fragment>", TERRAIN_WEATHER_PUDDLE_SHEEN);
  shader.fragmentShader = fragment;
}

/**
 * Patch a terrain material for the weather — once, when it is created, so
 * every terrain program is compiled with it from the start (the warm-up
 * included). `wet_response` is how readily its ground shows the wet.
 */
export function applyTerrainWeatherShading(material: MeshStandardMaterial, wet_response: number): void {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms): void => {
    patchTerrainWeatherShader(shader, wet_response);
  };
  material.customProgramCacheKey = (): string => TERRAIN_WEATHER_PROGRAM_KEY;
}
