import { describe, expect, test } from "bun:test";
import { createHeightfieldTerrain, type TerrainDefinition } from "@lorahworld/common/Terrain";
import { TERRAIN_TYPE_COLORS } from "@/game/world/terrain/terrain-colors";
import {
  MAX_OVERHEAD_RASTER_SIDE_PX,
  heightShade,
  parseHexColor,
  rasterizeOverheadTerrain,
  terrainWorldBounds,
  type OverheadTerrainRaster,
} from "./overhead-terrain-raster";
import { MAP_DEEP_WATER_COLOR, MAP_SHALLOW_WATER_COLOR } from "./overhead-terrain-painters";

function flat(
  id: string,
  x: number,
  y: number,
  z: number,
  size: number,
  terrain_type: TerrainDefinition["terrain_type"] = "GRASS",
): TerrainDefinition {
  return {
    type: "terrain",
    geometry_type: "flat",
    id,
    terrain_type,
    origin: [x, y, z],
    width: size,
    length: size,
  };
}

function pixel(
  raster: OverheadTerrainRaster,
  px: number,
  py: number,
): [number, number, number, number] {
  const i = (py * raster.width + px) * 4;
  return [
    raster.data[i] ?? -1,
    raster.data[i + 1] ?? -1,
    raster.data[i + 2] ?? -1,
    raster.data[i + 3] ?? -1,
  ];
}

describe("parseHexColor", () => {
  test("splits a hex swatch into channels", () => {
    expect(parseHexColor("#3AA02A")).toEqual([0x3a, 0xa0, 0x2a]);
  });
});

describe("heightShade", () => {
  test("sea level paints the swatch as authored", () => {
    expect(heightShade(0)).toBe(1);
  });
  test("higher ground is brighter, lower ground darker, within bounds", () => {
    expect(heightShade(5)).toBeGreaterThan(1);
    expect(heightShade(-2)).toBeLessThan(1);
    expect(heightShade(1000)).toBe(1.4);
    expect(heightShade(-1000)).toBe(0.6);
  });
});

describe("terrainWorldBounds", () => {
  test("is null with no terrain", () => {
    expect(terrainWorldBounds([])).toBeNull();
  });
  test("encloses every footprint", () => {
    expect(
      terrainWorldBounds([flat("a", -10, 0, 5, 10), flat("b", 20, 0, -30, 10)]),
    ).toEqual({ min_x: -10, max_x: 30, min_z: -30, max_z: 15 });
  });
});

describe("rasterizeOverheadTerrain", () => {
  test("returns null with nothing to draw", () => {
    expect(rasterizeOverheadTerrain([])).toBeNull();
  });

  test("covers the terrain footprint at the requested resolution", () => {
    const raster = rasterizeOverheadTerrain([flat("a", 4, 0, -6, 10)], 2);
    expect(raster).not.toBeNull();
    expect(raster?.width).toBe(20);
    expect(raster?.height).toBe(20);
    expect(raster?.origin_x).toBe(4);
    expect(raster?.origin_z).toBe(-6);
    expect(raster?.pixels_per_world_unit).toBe(2);
    expect(raster?.data.length).toBe(20 * 20 * 4);
  });

  test("paints a flat tile in its terrain type's swatch", () => {
    const raster = rasterizeOverheadTerrain([flat("a", 0, 0, 0, 4, "SAND")], 1);
    if (!raster) throw new Error("expected a raster");
    const [r, g, b] = parseHexColor(TERRAIN_TYPE_COLORS.SAND);
    expect(pixel(raster, 0, 0)).toEqual([r, g, b, 255]);
    expect(pixel(raster, 3, 3)).toEqual([r, g, b, 255]);
  });

  test("leaves uncovered pixels transparent", () => {
    const raster = rasterizeOverheadTerrain(
      [flat("a", 0, 0, 0, 2), flat("b", 4, 0, 4, 2)],
      1,
    );
    if (!raster) throw new Error("expected a raster");
    expect(pixel(raster, 3, 0)[3]).toBe(0);
    expect(pixel(raster, 0, 0)[3]).toBe(255);
    expect(pixel(raster, 5, 5)[3]).toBe(255);
  });

  test("north is the top row: smaller z lands on a smaller pixel row", () => {
    const raster = rasterizeOverheadTerrain(
      [flat("north", 0, 0, -2, 2, "SNOW"), flat("south", 0, 0, 0, 2, "DIRT")],
      1,
    );
    if (!raster) throw new Error("expected a raster");
    const snow = parseHexColor(TERRAIN_TYPE_COLORS.SNOW);
    const dirt = parseHexColor(TERRAIN_TYPE_COLORS.DIRT);
    expect(pixel(raster, 0, 0).slice(0, 3)).toEqual(snow);
    expect(pixel(raster, 0, 3).slice(0, 3)).toEqual(dirt);
  });

  test("higher tiles paint brighter than lower ones of the same type", () => {
    const raster = rasterizeOverheadTerrain(
      [flat("low", 0, -2, 0, 2, "STONE"), flat("high", 2, 8, 0, 2, "STONE")],
      1,
    );
    if (!raster) throw new Error("expected a raster");
    const [lowR] = pixel(raster, 0, 0);
    const [highR] = pixel(raster, 2, 0);
    expect(highR).toBeGreaterThan(lowR);
  });

  test("a ramp grades from its low edge to its high edge", () => {
    const ramp: TerrainDefinition = {
      type: "terrain",
      geometry_type: "shallow_ramp",
      id: "ramp",
      terrain_type: "GRASS",
      origin: [0, 0, 0],
      width: 8,
      length: 2,
      ascending: "east",
      rise: 4,
    };
    const raster = rasterizeOverheadTerrain([ramp], 1);
    if (!raster) throw new Error("expected a raster");
    const westG = pixel(raster, 0, 0)[1];
    const eastG = pixel(raster, 7, 0)[1];
    expect(eastG).toBeGreaterThan(westG);
  });

  test("cliffs darken the seam along their segment", () => {
    const cliff: TerrainDefinition = {
      type: "terrain",
      geometry_type: "cliff",
      id: "cliff",
      terrain_type: "STONE",
      origin: [0, 0, 2],
      width: 4,
      length: 0,
      facing: "south",
      base_end: 0,
      top_start: 1,
      top_end: 1,
    };
    const raster = rasterizeOverheadTerrain([flat("a", 0, 0, 0, 4), cliff], 1);
    if (!raster) throw new Error("expected a raster");
    const [plainR, plainG, plainB] = pixel(raster, 0, 0);
    const [seamR, seamG, seamB, seamA] = pixel(raster, 0, 2);
    expect(seamA).toBe(255);
    expect(seamR).toBeLessThan(plainR);
    expect(seamG).toBeLessThan(plainG);
    expect(seamB).toBeLessThan(plainB);
    // The seam is one pixel wide
    expect(pixel(raster, 0, 3)).toEqual([plainR, plainG, plainB, 255]);
  });

  test("coarsens the resolution rather than exceeding the side cap", () => {
    const raster = rasterizeOverheadTerrain(
      [flat("huge", 0, 0, 0, MAX_OVERHEAD_RASTER_SIDE_PX * 2)],
      2,
    );
    if (!raster) throw new Error("expected a raster");
    expect(raster.width).toBe(MAX_OVERHEAD_RASTER_SIDE_PX);
    expect(raster.height).toBe(MAX_OVERHEAD_RASTER_SIDE_PX);
    expect(raster.pixels_per_world_unit).toBe(0.5);
  });
});

describe("rasterizeOverheadTerrain on smooth ground", () => {
  test("paints each column's material by its height, and the water from shallow to deep", () => {
    // Dry grass rising over x >= 5, a beach, then the sea deepening to the west
    const tile = createHeightfieldTerrain({
      id: "smooth",
      terrain_type: "GRASS",
      origin_x: 0,
      origin_z: 0,
      width: 10,
      length: 10,
      heightAt: (x) => (x - 4) * 0.6,
      water: { level: 0, frozen: false },
    });
    const raster = rasterizeOverheadTerrain([tile])!;
    const ppu = raster.pixels_per_world_unit;
    const at = (x: number): [number, number, number, number] =>
      pixel(raster, Math.floor(x * ppu), Math.floor(5 * ppu));
    const grass = parseHexColor(TERRAIN_TYPE_COLORS.GRASS);
    expect(at(8.5)[1]).toBeGreaterThan(grass[1]); // high ground is brighter
    const shallow = at(3.5);
    const deep = at(0.25);
    // The shallows are close to the shallow swatch, the depths to the deep one
    const near = (a: readonly number[], b: readonly number[]): number =>
      Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
    const shallowRgb = parseHexColor(MAP_SHALLOW_WATER_COLOR);
    const deepRgb = parseHexColor(MAP_DEEP_WATER_COLOR);
    expect(near(shallow, shallowRgb)).toBeLessThan(near(shallow, deepRgb));
    expect(near(deep, deepRgb)).toBeLessThan(near(deep, shallowRgb));
    // Deeper water is darker blue than the shallows
    expect(deep[0] + deep[1]).toBeLessThan(shallow[0] + shallow[1]);
    expect(deep[2]).toBeGreaterThan(deep[0]);
  });
});
