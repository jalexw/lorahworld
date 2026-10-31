import { describe, expect, it } from "bun:test";
import { createHeightfieldTerrain } from "@lorahworld/common/Terrain";
import { buildWaterGeometries } from "./water-geometry";
import { WATER_WAVES, waterWaveHeight, waterWavesGlsl, waveSwell } from "./water-waves";

function tile(heightAt: (x: number, z: number) => number, frozen = false, frozen_exceptions?: number[]) {
  return createHeightfieldTerrain({
    id: crypto.randomUUID(),
    terrain_type: "SAND",
    origin_x: 20,
    origin_z: -10,
    width: 10,
    length: 10,
    heightAt,
    water: { level: 0, frozen, ...(frozen_exceptions ? { frozen_exceptions } : {}) },
  });
}

describe("buildWaterGeometries", () => {
  it("covers only the block columns whose ground dips under the water", () => {
    // Dry for x >= 25 (columns 5..9 are dry; column 4 dips under at x = 24)
    const sheets = buildWaterGeometries(tile((x) => (x - 24.5) * 0.4));
    expect(sheets.length).toBe(1);
    const geometry = sheets[0]!;
    expect(geometry.indices.length).toBe(5 * 10 * 6);
    expect(geometry.level).toBe(0);
    expect(geometry.frozen).toBe(false);
    // Every vertex sits on the surface, and knows the depth under it
    for (let v = 0; v < geometry.depths.length; v++) {
      expect(geometry.positions[v * 3 + 1]).toBe(0);
      const x = geometry.positions[v * 3]!;
      expect(geometry.depths[v]).toBeCloseTo(-(x - 24.5) * 0.4, 2);
    }
  });

  it("draws nothing over dry ground, and a sheet of ice over frozen water", () => {
    expect(buildWaterGeometries(tile(() => 1))).toEqual([]);
    const sheets = buildWaterGeometries(tile(() => -2, true));
    expect(sheets.length).toBe(1);
    expect(sheets[0]!.frozen).toBe(true);
    expect(sheets[0]!.indices.length).toBe(600);
  });

  it("splits the water into open water and floes of ice by column", () => {
    // Floes at columns (2, 0) and (3, 5); a lead through frozen water at (7, 7)
    const [open, ice] = buildWaterGeometries(tile(() => -2, false, [2, 5 * 10 + 3]));
    expect(open!.frozen).toBe(false);
    expect(open!.indices.length).toBe(98 * 6);
    expect(ice!.frozen).toBe(true);
    expect(ice!.indices.length).toBe(2 * 6);
    // The floe's triangles are its own column's, (2, 0): vertices 2, 3, 13, 14
    expect([...new Set(ice!.indices.slice(0, 6))].sort((a, b) => a - b)).toEqual([2, 3, 13, 14]);
    const [lead, sheet] = buildWaterGeometries(tile(() => -2, true, [7 * 10 + 7]));
    expect(lead!.frozen).toBe(false);
    expect(lead!.indices.length).toBe(6);
    expect(sheet!.indices.length).toBe(99 * 6);
  });
});

describe("water waves", () => {
  it("die down to nothing at the waterline and swell fully in deep water", () => {
    expect(waveSwell(0)).toBe(0);
    expect(waveSwell(-1)).toBe(0);
    expect(waveSwell(5)).toBe(1);
    expect(waterWaveHeight(3, 4, 1.5, 0)).toBe(0);
    const max = WATER_WAVES.reduce((sum, wave) => sum + wave.amplitude, 0);
    for (let t = 0; t < 10; t += 0.37) {
      expect(Math.abs(waterWaveHeight(t * 3, -t, t, 4))).toBeLessThanOrEqual(max);
    }
  });

  it("write their GLSL from the same waves", () => {
    const glsl = waterWavesGlsl();
    expect(glsl).toContain("float waveHeight(vec2 p, float t)");
    expect(glsl).toContain("vec2 waveSlope(vec2 p, float t)");
    expect(glsl.match(/sin\(/g)?.length).toBe(WATER_WAVES.length);
    expect(glsl).not.toContain("NaN");
  });
});
