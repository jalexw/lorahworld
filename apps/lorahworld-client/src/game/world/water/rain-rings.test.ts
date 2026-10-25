import { describe, expect, it } from "bun:test";
import {
  RAIN_RING_CELL,
  RAIN_RING_FADE_DISTANCE,
  RAIN_RING_MAX_CHANCE,
  RAIN_RING_REACH,
  rainRingDensity,
  rainRingFoam,
  rainRingLayer,
  rainRingsGlsl,
} from "./rain-rings";
import { WATER_SHADER_SOURCES, createWaterMaterial } from "./water-shader";

/** How many points of a grid over a patch of water show a ring's foam at time t. */
function foamCount(t: number, chance: number, eye: readonly [number, number] = [0, 0]): number {
  let count = 0;
  for (let x = -6; x < 6; x += 1 / 16) {
    for (let z = -6; z < 6; z += 1 / 8) {
      count += rainRingFoam(x, z, t, chance, eye[0], eye[1]);
    }
  }
  return count;
}

describe("rain rings", () => {
  it("rings the water only while it rains, more in a storm, never every cell", () => {
    expect(rainRingDensity(0, 0)).toBe(0);
    expect(rainRingDensity(1, 1)).toBe(0); // all of it snow
    expect(rainRingDensity(Number.NaN, 0)).toBe(0);
    const rain: number = rainRingDensity(1, 0);
    const storm: number = rainRingDensity(1.6, 0);
    expect(rain).toBeGreaterThan(0);
    expect(storm).toBeGreaterThan(rain);
    expect(rainRingDensity(10, 0)).toBe(RAIN_RING_MAX_CHANCE);
    expect(rainRingDensity(1, 0.5)).toBeCloseTo(rain / 2, 6);
  });

  it("draws nothing when dry, and more rings the harder it rains", () => {
    expect(foamCount(3.3, 0)).toBe(0);
    let light = 0;
    let heavy = 0;
    for (let t = 0; t < 8; t += 0.37) {
      light += foamCount(t, 0.15);
      heavy += foamCount(t, 0.85);
    }
    expect(light).toBeGreaterThan(0);
    expect(heavy).toBeGreaterThan(light * 2);
  });

  it("keeps every ring inside its cell", () => {
    expect(RAIN_RING_REACH * 2).toBeLessThanOrEqual(RAIN_RING_CELL);
    // Just inside a cell edge of the first grid there is never a ring of it
    for (let t = 0; t < 20; t += 0.13) {
      for (let k = -4; k <= 4; k++) {
        for (let s = -6; s < 6; s += 0.25) {
          const edge: number = k * RAIN_RING_CELL;
          expect(rainRingLayer(edge + 1e-4, s, t, 1, 0)).toBeLessThan(0.05);
          expect(rainRingLayer(s, edge + 1e-4, t, 1, 0)).toBeLessThan(0.05);
        }
      }
    }
  });

  it("fades the rings out away from the camera", () => {
    const far: number = RAIN_RING_FADE_DISTANCE + 10;
    expect(foamCount(2.2, 0.9, [far, 0])).toBe(0);
  });

  it("is the same pattern every time for the same moment", () => {
    expect(foamCount(4.4, 0.6)).toBe(foamCount(4.4, 0.6));
  });

  it("is drawn by the water shader from a uniform the effects drive", () => {
    expect(WATER_SHADER_SOURCES.fragment).toContain(rainRingsGlsl());
    expect(WATER_SHADER_SOURCES.fragment).toContain("uniform float uRain;");
    expect(WATER_SHADER_SOURCES.fragment).toContain("rainRingFoam(texel, uTime, uRain, cameraPosition)");
    expect(createWaterMaterial().uniforms.uRain.value).toBe(0);
  });
});
