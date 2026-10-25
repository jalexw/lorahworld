import { describe, expect, test } from "bun:test";
import { CustomBlending, OneFactor, ZeroFactor, type ShaderMaterial } from "three";
import { createCloudMaterial } from "./clouds/cloud-material";
import { createLightningBoltMaterial } from "./lightning/lightning-bolt-material";
import { createRainMaterial } from "./precipitation/rain-material";
import { createSnowMaterial } from "./precipitation/snow-material";

const BOX = { half_extent: 10, top: 12, bottom: -4 } as const;

/** Every uniform the material carries (bar three's fog ones) is declared in one of its shaders. */
function expectUniformsDeclared(material: ShaderMaterial): void {
  const source = `${material.vertexShader}\n${material.fragmentShader}`;
  for (const name of Object.keys(material.uniforms)) {
    if (name.startsWith("fog")) {
      continue;
    }
    expect(source).toMatch(new RegExp(`uniform \\w+ ${name};`));
  }
}

/** Blends colour as asked but leaves the frame's alpha untouched. */
function expectAlphaKept(material: ShaderMaterial): void {
  expect(material.blending).toBe(CustomBlending);
  expect(material.blendSrcAlpha).toBe(ZeroFactor);
  expect(material.blendDstAlpha).toBe(OneFactor);
}

describe("weather materials", () => {
  test("the clouds draw in the sky layer: opaque pass, depth-tested but not written, no fog, alpha kept", () => {
    const material = createCloudMaterial();
    expect(material.transparent).toBe(false);
    expect(material.depthTest).toBe(true);
    expect(material.depthWrite).toBe(false);
    expect(material.fog).toBe(false);
    expectAlphaKept(material);
    expectUniformsDeclared(material);
    expect(material.fragmentShader).toContain("#include <colorspace_fragment>");
  });

  test("a lightning bolt is added onto the world, depth-tested and never fogged", () => {
    const material = createLightningBoltMaterial();
    expect(material.transparent).toBe(true);
    expect(material.depthTest).toBe(true);
    expect(material.depthWrite).toBe(false);
    expect(material.fog).toBe(false);
    expect(material.blendSrc).toBe(OneFactor);
    expect(material.blendDst).toBe(OneFactor);
    expectAlphaKept(material);
    expectUniformsDeclared(material);
  });

  test("rain and snow are fogged like the scene and write no depth", () => {
    for (const material of [createRainMaterial(BOX), createSnowMaterial(BOX)]) {
      expect(material.transparent).toBe(true);
      expect(material.depthWrite).toBe(false);
      expect(material.fog).toBe(true);
      expect(material.uniforms.fogColor).toBeDefined();
      expect(material.vertexShader).toContain("#include <fog_vertex>");
      expect(material.fragmentShader).toContain("#include <fog_fragment>");
      expectUniformsDeclared(material);
    }
  });
});
