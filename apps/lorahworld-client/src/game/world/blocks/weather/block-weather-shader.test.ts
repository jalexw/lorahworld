import { describe, expect, it } from "bun:test";
import {
  MeshStandardMaterial,
  ShaderLib,
  type Material,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from "three";
import { BLOCK_TYPES } from "@lorahworld/common/Blocks";
import { createBlockMaterial, disposeBlockMaterial } from "../block-appearance";
import { CROP_SOIL_GROUP, CROP_STALK_GROUP } from "../farm-block-appearance";
import { BLOCK_SWAY_ATTRIBUTE } from "./block-sway-weights";
import { LEAF_BLOCK_WEATHER, PLANT_BLOCK_WEATHER, SOLID_BLOCK_WEATHER } from "./block-weather-profile";
import {
  BLOCK_WEATHER_ANCHORS,
  BLOCK_WEATHER_PROGRAM_KEY,
  applyBlockWeather,
  patchBlockWeatherShaders,
  type IBlockWeatherMaterialUniforms,
} from "./block-weather-shader";
import { createBlockWeatherUniforms } from "./block-weather-uniforms";

/** Run a material's onBeforeCompile on the standard shaders, as the renderer would. */
function compile(material: Material): WebGLProgramParametersWithUniforms {
  const parameters = {
    uniforms: {},
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
  } as unknown as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(parameters, null as unknown as WebGLRenderer);
  return parameters;
}

function count(source: string, part: string): number {
  return source.split(part).length - 1;
}

describe("block weather shader patch", () => {
  it("finds each of its anchors exactly once in the standard material's shaders", () => {
    const { vertexShader, fragmentShader } = ShaderLib.standard;
    expect(count(vertexShader, BLOCK_WEATHER_ANCHORS.common)).toBe(1);
    expect(count(vertexShader, BLOCK_WEATHER_ANCHORS.begin_vertex)).toBe(1);
    expect(count(fragmentShader, BLOCK_WEATHER_ANCHORS.common)).toBe(1);
    expect(count(fragmentShader, BLOCK_WEATHER_ANCHORS.roughness)).toBe(1);
  });

  it("declares what it uses and sways only instanced blocks", () => {
    const { vertex, fragment } = patchBlockWeatherShaders(
      ShaderLib.standard.vertexShader,
      ShaderLib.standard.fragmentShader,
    );
    for (const name of ["uBlockWind", "uBlockWetness", "uBlockSway", "uBlockWetResponse", "vBlockWet"]) {
      expect(vertex).toContain(name);
    }
    expect(vertex).toContain(`attribute float ${BLOCK_SWAY_ATTRIBUTE};`);
    expect(fragment).toContain("varying float vBlockWet;");
    // The declarations come before main, the sway after `transformed` exists
    expect(vertex.indexOf("uniform vec4 uBlockSway")).toBeLessThan(vertex.indexOf("void main"));
    expect(vertex.indexOf("transformed +=")).toBeGreaterThan(vertex.indexOf(BLOCK_WEATHER_ANCHORS.begin_vertex));
    const sway: string = vertex.slice(vertex.indexOf("#ifdef USE_INSTANCING\n{"));
    expect(sway.indexOf("transformed +=")).toBeLessThan(sway.indexOf("#endif"));
    expect(fragment.indexOf("roughnessFactor = mix")).toBeGreaterThan(
      fragment.indexOf(BLOCK_WEATHER_ANCHORS.roughness),
    );
  });

  it("compiles the same code under one key whatever the profile, so programs are shared", () => {
    const shared = createBlockWeatherUniforms();
    const grass = applyBlockWeather(new MeshStandardMaterial(), PLANT_BLOCK_WEATHER, shared);
    const stone = applyBlockWeather(new MeshStandardMaterial(), SOLID_BLOCK_WEATHER, shared);
    expect(grass.customProgramCacheKey()).toBe(BLOCK_WEATHER_PROGRAM_KEY);
    expect(stone.customProgramCacheKey()).toBe(BLOCK_WEATHER_PROGRAM_KEY);
    const a = compile(grass);
    const b = compile(stone);
    expect(a.vertexShader).toBe(b.vertexShader);
    expect(a.fragmentShader).toBe(b.fragmentShader);
    // Compiling again (another program variant) patches the same way
    expect(compile(grass).vertexShader).toBe(a.vertexShader);
  });

  it("hands every material the one shared weather and its own profile", () => {
    const shared = createBlockWeatherUniforms();
    const leaves = applyBlockWeather(new MeshStandardMaterial(), LEAF_BLOCK_WEATHER, shared);
    const { uniforms } = compile(leaves);
    expect(uniforms.uBlockWind).toBe(shared.uBlockWind);
    expect(uniforms.uBlockWetness).toBe(shared.uBlockWetness);
    const own = uniforms as unknown as IBlockWeatherMaterialUniforms;
    expect(own.uBlockSway.value.toArray()).toEqual([
      LEAF_BLOCK_WEATHER.lean,
      LEAF_BLOCK_WEATHER.flutter,
      LEAF_BLOCK_WEATHER.flutter_speed,
      LEAF_BLOCK_WEATHER.phase_by_vertex,
    ]);
    expect(own.uBlockWetResponse.value).toBe(LEAF_BLOCK_WEATHER.wet);
  });

  it("patches every material of every block type at creation", () => {
    for (const block_type of BLOCK_TYPES) {
      const material = createBlockMaterial(block_type);
      for (const entry of Array.isArray(material) ? material : [material]) {
        expect(entry.customProgramCacheKey()).toBe(BLOCK_WEATHER_PROGRAM_KEY);
        expect(entry.userData.blockWeather).toBeDefined();
      }
      disposeBlockMaterial(material);
    }
  });

  it("gives a crop's soil and stalks their own profiles", () => {
    const materials = createBlockMaterial("WHEAT", 2) as MeshStandardMaterial[];
    const sway = (index: number): number[] =>
      (materials[index]!.userData.blockWeather as IBlockWeatherMaterialUniforms).uBlockSway.value.toArray();
    expect(sway(CROP_SOIL_GROUP)[0]).toBe(0);
    expect(sway(CROP_STALK_GROUP)[0]).toBeGreaterThan(0);
    disposeBlockMaterial(materials);
  });
});
