import { describe, it, expect } from "bun:test";
import {
  createTerrainHeightSampler,
  DEFAULT_GROUND_HEIGHT,
  TerrainHeightIndex,
  terrainSurfaceCornerHeights,
  terrainSurfaceHeightAt,
} from "./TerrainGeometry";
import type {
  CliffTerrainDefinition,
  FlatTerrainDefinition,
  RampTerrainDefinition,
  TerrainDirection,
} from "./Terrain";

function makeFlat(
  origin: [number, number, number],
  size: number = 10,
): FlatTerrainDefinition {
  return {
    type: "terrain",
    geometry_type: "flat",
    terrain_type: "GRASS",
    id: crypto.randomUUID(),
    width: size,
    length: size,
    origin,
  };
}

function makeRamp(
  origin: [number, number, number],
  ascending: TerrainDirection,
  rise: number,
  size: number = 10,
): RampTerrainDefinition {
  return {
    type: "terrain",
    geometry_type: rise > 1 ? "steep_ramp" : "shallow_ramp",
    terrain_type: "GRASS",
    id: crypto.randomUUID(),
    width: size,
    length: size,
    origin,
    ascending,
    rise,
  };
}

describe("terrainSurfaceHeightAt", () => {
  it("returns the origin height anywhere on a flat tile", () => {
    const flat = makeFlat([0, 3, 0]);
    expect(terrainSurfaceHeightAt(flat, 0, 0)).toBe(3);
    expect(terrainSurfaceHeightAt(flat, 5, 5)).toBe(3);
    expect(terrainSurfaceHeightAt(flat, 10, 10)).toBe(3);
  });

  it("returns null outside the footprint", () => {
    const flat = makeFlat([0, 3, 0]);
    expect(terrainSurfaceHeightAt(flat, -0.01, 5)).toBeNull();
    expect(terrainSurfaceHeightAt(flat, 5, 10.01)).toBeNull();
  });

  it.each([
    // [ascending, sample point, expected height]
    ["east", [10, 5], 2] as const,
    ["east", [0, 5], 0] as const,
    ["east", [5, 5], 1] as const,
    ["west", [0, 5], 2] as const,
    ["west", [10, 5], 0] as const,
    ["south", [5, 10], 2] as const,
    ["south", [5, 0], 0] as const,
    ["north", [5, 0], 2] as const,
    ["north", [5, 10], 0] as const,
  ])(
    "interpolates ramps ascending %s at %p to height %d",
    (ascending, [x, z], expected) => {
      const ramp = makeRamp([0, 0, 0], ascending, 2);
      expect(terrainSurfaceHeightAt(ramp, x, z)).toBeCloseTo(expected, 10);
    },
  );

  it("returns null for cliff faces (no walkable surface)", () => {
    const cliff: CliffTerrainDefinition = {
      type: "terrain",
      geometry_type: "cliff",
      terrain_type: "STONE",
      id: crypto.randomUUID(),
      width: 10,
      length: 0,
      origin: [0, 0, 0],
      facing: "north",
      base_end: 0,
      top_start: 2,
      top_end: 2,
    };
    expect(terrainSurfaceHeightAt(cliff, 5, 0)).toBeNull();
  });
});

describe("terrainSurfaceCornerHeights", () => {
  it("matches the ramp orientation", () => {
    const ramp = makeRamp([0, 1, 0], "south", 2);
    const corners = terrainSurfaceCornerHeights(ramp);
    expect(corners.north_west).toBeCloseTo(1, 10);
    expect(corners.north_east).toBeCloseTo(1, 10);
    expect(corners.south_west).toBeCloseTo(3, 10);
    expect(corners.south_east).toBeCloseTo(3, 10);
  });
});

describe("createTerrainHeightSampler", () => {
  it("samples heights across multiple tiles and defaults elsewhere", () => {
    const sampler = createTerrainHeightSampler(
      [makeFlat([0, 2, 0]), makeRamp([10, 0, 0], "east", 1)],
      10,
    );
    expect(sampler(5, 5)).toBe(2);
    expect(sampler(15, 5)).toBeCloseTo(0.5, 10);
    // Far away from all terrain: default ground level
    expect(sampler(500, 500)).toBe(DEFAULT_GROUND_HEIGHT);
  });

  it("prefers the highest surface when footprints overlap", () => {
    const sampler = createTerrainHeightSampler(
      [makeFlat([0, 0, 0]), makeFlat([0, 4, 0])],
      10,
    );
    expect(sampler(5, 5)).toBe(4);
  });

  it("keeps negative-height surfaces instead of the default", () => {
    const ocean = makeFlat([0, -1, 0]);
    ocean.terrain_type = "OCEAN";
    const sampler = createTerrainHeightSampler([ocean], 10);
    expect(sampler(5, 5)).toBe(-1);
  });

  it("throws for an invalid bucket size", () => {
    expect(() => createTerrainHeightSampler([], 0)).toThrow(TypeError);
  });
});

describe("TerrainHeightIndex.remove", () => {
  it("forgets a piece, leaving its neighbours and the default ground", () => {
    const index = new TerrainHeightIndex(10);
    const west = makeFlat([0, 2, 0]);
    const east = makeFlat([10, 4, 0]);
    index.add(west);
    index.add(east);
    index.remove(west);
    expect(index.sample(5, 5)).toBe(DEFAULT_GROUND_HEIGHT);
    expect(index.sample(15, 5)).toBe(4);
    // Removing a piece never indexed is a no-op
    index.remove(makeFlat([40, 9, 0]));
    expect(index.sample(15, 5)).toBe(4);
  });
});

describe("TerrainHeightIndex.sampleSurfaceType", () => {
  it("names the highest covering surface's material, or null off the terrain", () => {
    const index = new TerrainHeightIndex(10);
    const grass = makeFlat([0, 2, 0]);
    const snow: FlatTerrainDefinition = { ...makeFlat([0, 6, 0], 5), terrain_type: "SNOW" };
    index.add(grass);
    index.add(snow);
    expect(index.sampleSurfaceType(2, 2)).toBe("SNOW");
    expect(index.sampleSurfaceType(8, 8)).toBe("GRASS");
    expect(index.sampleSurfaceType(40, 40)).toBeNull();
  });
});
