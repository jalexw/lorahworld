import { describe, expect, it } from "bun:test";
import {
  createHeightfieldTerrain,
  heightfieldGroundHeightAt,
  heightfieldMinHeight,
  heightfieldVertexHeight,
  type HeightfieldTerrainDefinition,
} from "@/Terrain";
import {
  TERRAIN_BRUSH_STEP,
  TERRAIN_BRUSH_TOOLS,
  applyTerrainStroke,
  terrainBrushFalloff,
  terrainBrushToolIds,
} from "@/MapEditor";

const SIZE = 10;

function tile(chunk_x: number, chunk_z: number, heightAt: (x: number, z: number) => number = () => 5) {
  return createHeightfieldTerrain({
    id: crypto.randomUUID(),
    terrain_type: "GRASS",
    origin_x: chunk_x * SIZE,
    origin_z: chunk_z * SIZE,
    width: SIZE,
    length: SIZE,
    heightAt,
  });
}

/** A 3×3 chunk patch of level ground, the brush laid on the middle chunk's west border. */
function patch(heightAt?: (x: number, z: number) => number): HeightfieldTerrainDefinition[] {
  const tiles: HeightfieldTerrainDefinition[] = [];
  for (let z = -1; z <= 1; z++) {
    for (let x = -1; x <= 1; x++) {
      tiles.push(tile(x, z, heightAt));
    }
  }
  return tiles;
}

/** Ground height of whichever (new or old) tile holds a point. */
function ground(tiles: readonly HeightfieldTerrainDefinition[], x: number, z: number): number[] {
  return tiles
    .map((t) => heightfieldGroundHeightAt(t, x, z))
    .filter((h): h is number => h !== null);
}

function merged(before: readonly HeightfieldTerrainDefinition[], after: readonly HeightfieldTerrainDefinition[]) {
  return before.map((t) => after.find((n) => n.id === t.id) ?? t);
}

describe("the terrain brush", () => {
  it("names every tool", () => {
    expect(Object.keys(TERRAIN_BRUSH_TOOLS).sort()).toEqual([...terrainBrushToolIds].sort());
  });

  it("is strongest at the middle and fades to nothing at the rim", () => {
    expect(terrainBrushFalloff(0, 3)).toBe(1);
    expect(terrainBrushFalloff(1.5, 3)).toBeCloseTo(0.5);
    expect(terrainBrushFalloff(3, 3)).toBe(0);
    expect(terrainBrushFalloff(9, 3)).toBe(0);
  });

  it("raises the ground across a chunk border without a seam", () => {
    const tiles = patch();
    const result = applyTerrainStroke(tiles, { tool: "raise", center: [0, 4], radius: 3 })!;
    expect(result.moved.get("0,4")).toBe(5 + TERRAIN_BRUSH_STEP);
    // The two tiles either side of x = 0, and only those, changed
    expect(result.tiles).toHaveLength(2);
    const after = merged(tiles, result.tiles);
    for (const z of [2, 3.5, 4, 5.25, 6]) {
      const heights = ground(after, 0, z);
      expect(heights.length).toBe(2);
      expect(heights[0]).toBeCloseTo(heights[1]!, 9);
    }
    expect(Math.max(...ground(after, 0, 4))).toBe(5.5);
    // Beyond the rim the ground is as it was
    expect(ground(after, 4, 4)[0]).toBe(5);
  });

  it("keeps each tile's apron in step with its neighbour's footprint", () => {
    const tiles = patch();
    const after = merged(tiles, applyTerrainStroke(tiles, { tool: "raise", center: [1, 4], radius: 3 })!.tiles);
    const west = after[3]!; // chunk (-1, 0)
    const middle = after[4]!; // chunk (0, 0)
    // West's apron column i = 11 is the middle's i = 1
    for (let j = 0; j <= SIZE; j++) {
      expect(heightfieldVertexHeight(west, SIZE + 1, j)).toBe(heightfieldVertexHeight(middle, 1, j));
    }
  });

  it("lowers, keeping each tile's origin at its lowest footprint height", () => {
    const tiles = patch();
    const result = applyTerrainStroke(tiles, { tool: "lower", center: [5, 5], radius: 2 })!;
    expect(result.tiles).toHaveLength(1);
    const lowered = result.tiles[0]!;
    expect(heightfieldVertexHeight(lowered, 5, 5)).toBe(5 - TERRAIN_BRUSH_STEP);
    expect(lowered.origin[1]).toBe(heightfieldMinHeight(lowered));
    expect(lowered.origin[1]).toBe(4.5);
    // The tiles given are left as they were
    expect(heightfieldVertexHeight(tiles[4]!, 5, 5)).toBe(5);
  });

  it("flattens to the level asked for (or the ground at the middle) over its inner half", () => {
    const sloped = patch((x) => 5 + x * 0.25);
    const result = applyTerrainStroke(sloped, { tool: "flatten", center: [5, 5], radius: 4 })!;
    const after = merged(sloped, result.tiles);
    for (const x of [4, 5, 6]) {
      expect(ground(after, x, 5)[0]).toBeCloseTo(5 + 5 * 0.25, 2);
    }
    const levelled = merged(sloped, applyTerrainStroke(sloped, { tool: "flatten", center: [5, 5], radius: 4, level: 9 })!.tiles);
    expect(ground(levelled, 5, 5)[0]).toBe(9);
  });

  it("smooths a spike down towards its neighbours", () => {
    const spiky = patch((x, z) => (x === 5 && z === 5 ? 9 : 5));
    const after = merged(spiky, applyTerrainStroke(spiky, { tool: "smooth", center: [5, 5], radius: 2 })!.tiles);
    const peak = ground(after, 5, 5)[0]!;
    expect(peak).toBeLessThan(9);
    expect(peak).toBeGreaterThan(5);
  });

  it("does nothing where there is no smooth ground under the brush", () => {
    expect(applyTerrainStroke([], { tool: "raise", center: [0, 0], radius: 3 })).toBeNull();
    expect(applyTerrainStroke(patch(), { tool: "raise", center: [100, 100], radius: 3 })).toBeNull();
  });
});
