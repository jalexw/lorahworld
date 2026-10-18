import { describe, expect, it } from "bun:test";
import type { FlatTerrainDefinition, RampTerrainDefinition } from "./Terrain";
import { terrainRestingCellY } from "./resting-cell";
import { createHeightfieldTerrain } from "./heightfield";
import { sampleTerrainSurface, isWaterNearCell } from "@/Farming/farm-surroundings";
import { checkTillCell } from "@/Farming/tilling";

function flat(height: number, terrain_type: FlatTerrainDefinition["terrain_type"] = "GRASS"): FlatTerrainDefinition {
  return {
    type: "terrain",
    geometry_type: "flat",
    terrain_type,
    id: crypto.randomUUID(),
    width: 10,
    length: 10,
    origin: [0, height, 0],
  };
}

const ramp: RampTerrainDefinition = {
  type: "terrain",
  geometry_type: "shallow_ramp",
  terrain_type: "GRASS",
  id: crypto.randomUUID(),
  width: 10,
  length: 10,
  origin: [0, 0, 0],
  ascending: "east",
  rise: 1,
};

const meadow = createHeightfieldTerrain({
  id: crypto.randomUUID(),
  terrain_type: "GRASS",
  origin_x: 0,
  origin_z: 0,
  width: 10,
  length: 10,
  // A gentle slope down to a pond under water at 0 along x < 2
  heightAt: (x) => 1.2 + (x - 2) * 0.1 - (x < 2 ? 2 : 0) * (2 - x) * 0.5,
  water: { level: 0, frozen: false },
});

describe("terrainRestingCellY", () => {
  it("rests things on flat ground at whole-block heights only, never on ramps or water", () => {
    expect(terrainRestingCellY(flat(2), 3, 3)).toBe(2);
    expect(terrainRestingCellY(flat(2.5), 3, 3)).toBeNull();
    expect(terrainRestingCellY(flat(-1, "OCEAN"), 3, 3)).toBeNull();
    expect(terrainRestingCellY(flat(2), 10, 3)).toBeNull(); // off the tile
    expect(terrainRestingCellY(ramp, 3, 3)).toBeNull();
  });

  it("rests things on smooth ground in the cell holding a dry, level column's lowest ground", () => {
    expect(terrainRestingCellY(meadow, 5, 5)).toBe(1);
    expect(terrainRestingCellY(meadow, 0, 5)).toBeNull(); // in the pond
  });
});

describe("farming on smooth ground", () => {
  it("tills a gentle, dry column of grass in the cell its ground rests in", () => {
    const lookups = {
      blockTypeAt: () => undefined,
      terrainSurfaceAt: (x: number, z: number) => sampleTerrainSurface([meadow], x, z),
    };
    expect(sampleTerrainSurface([meadow], 5.5, 5.5)?.rest_cell_y).toBe(1);
    expect(checkTillCell([5, 1, 5], lookups)).toEqual({ ok: true, clears: null });
    expect(checkTillCell([5, 2, 5], lookups).ok).toBe(false);
    expect(checkTillCell([0, -1, 5], lookups).ok).toBe(false); // under water
    // The pond's shore is sand, not tillable
    expect(sampleTerrainSurface([meadow], 1.5, 5.5)?.terrain_type).toBe("SAND");
  });

  it("finds the water standing over smooth ground near a crop", () => {
    const terrain = { terrains: { [meadow.id]: meadow }, chunks: { "(0,0)": [meadow.id] } };
    expect(isWaterNearCell(terrain, 10, [2, 1, 5], 2, 2)).toBe(true);
    expect(isWaterNearCell(terrain, 10, [8, 1, 5], 2, 2)).toBe(false);
  });
});
