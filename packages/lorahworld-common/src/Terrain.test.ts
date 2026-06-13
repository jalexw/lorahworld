import { describe, it, expect } from "bun:test";
import { z } from "zod";
import {
  createTerrainDefinitionSchema,
  oppositeTerrainDirection,
  TERRAIN_DIRECTIONS,
  type TerrainDefinition,
} from "./Terrain";

const terrainDefinitionSchema = createTerrainDefinitionSchema(z);

const FLAT_TERRAIN: TerrainDefinition = {
  type: "terrain",
  geometry_type: "flat",
  terrain_type: "GRASS",
  id: "11111111-1111-4111-8111-111111111111",
  width: 10,
  length: 10,
  origin: [0, 2, 0],
};

const SHALLOW_RAMP_TERRAIN: TerrainDefinition = {
  type: "terrain",
  geometry_type: "shallow_ramp",
  terrain_type: "GRASS",
  id: "22222222-2222-4222-8222-222222222222",
  width: 10,
  length: 10,
  origin: [10, 0, 0],
  ascending: "east",
  rise: 1,
};

const STEEP_RAMP_TERRAIN: TerrainDefinition = {
  type: "terrain",
  geometry_type: "steep_ramp",
  terrain_type: "STONE",
  id: "33333333-3333-4333-8333-333333333333",
  width: 10,
  length: 10,
  origin: [20, 0, 0],
  ascending: "north",
  rise: 2,
};

const CLIFF_TERRAIN: TerrainDefinition = {
  type: "terrain",
  geometry_type: "cliff",
  terrain_type: "STONE",
  id: "44444444-4444-4444-8444-444444444444",
  width: 10,
  length: 0,
  origin: [0, 0, 10],
  facing: "south",
  base_end: 0,
  top_start: 3,
  top_end: 3,
};

describe("TerrainDefinition schema", () => {
  it.each([
    ["flat", FLAT_TERRAIN],
    ["shallow_ramp", SHALLOW_RAMP_TERRAIN],
    ["steep_ramp", STEEP_RAMP_TERRAIN],
    ["cliff", CLIFF_TERRAIN],
  ] as const)("accepts a valid '%s' terrain definition", (_label, terrain) => {
    const parsed = terrainDefinitionSchema.safeParse(terrain);
    expect(parsed.success).toBe(true);
  });

  it("rejects unknown geometry types", () => {
    const parsed = terrainDefinitionSchema.safeParse({
      ...FLAT_TERRAIN,
      geometry_type: "dome",
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects ramps without an ascent direction", () => {
    const { ascending: _ascending, ...rampWithoutDirection } =
      SHALLOW_RAMP_TERRAIN as Extract<
        TerrainDefinition,
        { geometry_type: "shallow_ramp" }
      >;
    const parsed = terrainDefinitionSchema.safeParse(rampWithoutDirection);
    expect(parsed.success).toBe(false);
  });

  it("rejects ramps with a non-positive rise", () => {
    const parsed = terrainDefinitionSchema.safeParse({
      ...SHALLOW_RAMP_TERRAIN,
      rise: 0,
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects cliffs missing their top edge heights", () => {
    const { top_start: _top_start, ...cliffWithoutTop } =
      CLIFF_TERRAIN as Extract<TerrainDefinition, { geometry_type: "cliff" }>;
    const parsed = terrainDefinitionSchema.safeParse(cliffWithoutTop);
    expect(parsed.success).toBe(false);
  });

  it("rejects unknown terrain types", () => {
    const parsed = terrainDefinitionSchema.safeParse({
      ...FLAT_TERRAIN,
      terrain_type: "LAVA",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("oppositeTerrainDirection", () => {
  it("is an involution over all directions", () => {
    for (const direction of TERRAIN_DIRECTIONS) {
      const opposite = oppositeTerrainDirection(direction);
      expect(opposite).not.toBe(direction);
      expect(oppositeTerrainDirection(opposite)).toBe(direction);
    }
  });
});
