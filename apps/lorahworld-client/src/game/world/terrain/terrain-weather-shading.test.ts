import { describe, expect, test } from "bun:test";
import { MeshStandardMaterial, ShaderChunk, ShaderLib, type WebGLProgramParametersWithUniforms } from "three";
import { TERRAIN_TYPES } from "@lorahworld/common/Terrain";
import {
  patchTerrainWeatherShader,
  TERRAIN_WEATHER_PROGRAM_KEY,
  TERRAIN_WET_RESPONSE,
  terrainWeatherUniforms,
} from "./terrain-weather-shading";
import { DIRECTIONAL_LIGHT_INFO_ANCHOR, shadedLightsFragmentBegin } from "./terrain-weather-glsl";
import {
  getIceSheetMaterial,
  getTerrainMaterial,
  terrainCliffMaterialKey,
  terrainSurfaceMaterialKey,
} from "./terrain-materials";

function standardShader(): WebGLProgramParametersWithUniforms {
  return {
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
    uniforms: {},
  } as unknown as WebGLProgramParametersWithUniforms;
}

/** Run a material's onBeforeCompile on a fresh copy of the standard shader. */
function compileWith(material: MeshStandardMaterial): WebGLProgramParametersWithUniforms {
  const shader = standardShader();
  material.onBeforeCompile(shader, undefined as never);
  return shader;
}

describe("terrain weather shading", () => {
  test("finds every anchor it splices into in three's standard shader", () => {
    const shader = standardShader();
    patchTerrainWeatherShader(shader, 1);
    expect(shader.vertexShader).toContain("vWeatherWorld = ");
    expect(shader.vertexShader).toContain("varying vec3 vWeatherWorld;");
    expect(shader.fragmentShader).toContain("uniform sampler2D uWeatherCloudShadowMap;");
    expect(shader.fragmentShader).toContain("diffuseColor.rgb *= 1.0 - 0.22 * weatherWet");
    expect(shader.fragmentShader).toContain("roughnessFactor = mix( roughnessFactor, 0.12, weatherPuddle );");
    expect(shader.fragmentShader).toContain("float weatherSunlight =");
    expect(shader.fragmentShader).toContain("directLight.color *= weatherSunlight;");
    expect(shader.fragmentShader).toContain("weatherFresnel");
    expect(shader.fragmentShader).not.toContain("#include <lights_fragment_begin>");
  });

  test("splices in each piece in the order the shader needs it", () => {
    const shader = standardShader();
    patchTerrainWeatherShader(shader, 1);
    const f = shader.fragmentShader;
    const order = [
      "uniform float uWeatherWetness;",
      "#include <map_fragment>",
      "float weatherWet =",
      "#include <roughnessmap_fragment>",
      "roughnessFactor = mix( roughnessFactor, 0.45",
      "float weatherSunlight =",
      "directLight.color *= weatherSunlight;",
      "weatherFresnel",
      "#include <opaque_fragment>",
    ].map((needle) => f.indexOf(needle));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // The world position is taken once the vertex is transformed
    const v = shader.vertexShader;
    expect(v.indexOf("vWeatherWorld = ")).toBeGreaterThan(v.indexOf("#include <worldpos_vertex>"));
  });

  test("shades only the directional light with the clouds", () => {
    expect(ShaderChunk.lights_fragment_begin).toContain(DIRECTIONAL_LIGHT_INFO_ANCHOR);
    const shaded = shadedLightsFragmentBegin();
    expect(shaded.match(/weatherSunlight/g)?.length).toBe(1);
    // Inside the directional lights' block: after the point and spot lights', before the rest
    expect(shaded.indexOf("weatherSunlight")).toBeGreaterThan(shaded.indexOf("NUM_DIR_LIGHTS > 0"));
    expect(shaded.indexOf("weatherSunlight")).toBeGreaterThan(shaded.indexOf("NUM_SPOT_LIGHTS > 0"));
    expect(shaded.indexOf("weatherSunlight")).toBeLessThan(shaded.indexOf("NUM_RECT_AREA_LIGHTS > 0"));
  });

  test("shares one set of uniforms across every terrain material, each with its own wet response", () => {
    const grass = compileWith(getTerrainMaterial(terrainSurfaceMaterialKey("GRASS")));
    const snow = compileWith(getTerrainMaterial(terrainSurfaceMaterialKey("SNOW")));
    const ice = compileWith(getIceSheetMaterial());
    for (const name of Object.keys(terrainWeatherUniforms)) {
      expect(grass.uniforms[name]).toBe(terrainWeatherUniforms[name]!);
      expect(snow.uniforms[name]).toBe(terrainWeatherUniforms[name]!);
      expect(ice.uniforms[name]).toBe(terrainWeatherUniforms[name]!);
    }
    expect(grass.uniforms.uWeatherWetResponse!.value).toBe(1);
    expect(snow.uniforms.uWeatherWetResponse!.value).toBe(0);
    expect(ice.uniforms.uWeatherWetResponse!.value).toBe(0);
  });

  test("patches every terrain material alike, so they keep sharing programs", () => {
    const materials = [
      getTerrainMaterial(terrainSurfaceMaterialKey("GRASS")),
      getTerrainMaterial(terrainSurfaceMaterialKey("SAND")),
      getTerrainMaterial(terrainCliffMaterialKey("STONE")),
      getIceSheetMaterial(),
    ];
    for (const material of materials) {
      expect(material.customProgramCacheKey()).toBe(TERRAIN_WEATHER_PROGRAM_KEY);
      expect(compileWith(material).fragmentShader).toBe(compileWith(materials[0]!).fragmentShader);
    }
  });

  test("keeps snow and ice dry and covers every terrain type", () => {
    for (const terrain_type of TERRAIN_TYPES) {
      expect(TERRAIN_WET_RESPONSE[terrain_type]).toBeGreaterThanOrEqual(0);
    }
    expect(TERRAIN_WET_RESPONSE.SNOW).toBe(0);
    expect(TERRAIN_WET_RESPONSE.ICE).toBe(0);
  });
});
