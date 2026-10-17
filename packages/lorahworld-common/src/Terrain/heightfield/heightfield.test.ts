import { describe, expect, it } from "bun:test";
import {
  createHeightfieldTerrain,
  heightfieldCellTerrainType,
  heightfieldGridSize,
  heightfieldGroundHeightAt,
  heightfieldRestingCellY,
  heightfieldSurfaceHeightAt,
  heightfieldVertexHeight,
  heightfieldWaterLevelAt,
  HEIGHTFIELD_ROCK_CELL_MIN_RISE,
  type IHeightfieldTileSpec,
} from ".";
import { TerrainHeightIndex, terrainSurfaceHeightAt } from "../TerrainGeometry";
import { createWorldCollision } from "@/Blocks/block-collision";
import {
  bodyFootprint,
  maxTerrainHeightUnderFootprint,
} from "@/physics/collision/body-footprint";
import type { HeightfieldTerrainDefinition } from "../Terrain";

const rolling = (x: number, z: number): number =>
  2 + Math.sin(x * 0.37) * 1.3 + Math.cos(z * 0.23 + x * 0.11) * 0.9;

function tile(
  origin_x: number,
  origin_z: number,
  overrides: Partial<IHeightfieldTileSpec> = {},
): HeightfieldTerrainDefinition {
  return createHeightfieldTerrain({
    id: crypto.randomUUID(),
    terrain_type: "GRASS",
    origin_x,
    origin_z,
    width: 10,
    length: 10,
    heightAt: rolling,
    ...overrides,
  });
}

describe("heightfield grid", () => {
  it("stores the footprint's vertices plus a one-vertex apron", () => {
    const t = tile(0, 0);
    expect(t.heights.length).toBe(heightfieldGridSize(10, 10));
    expect(t.heights.length).toBe(13 * 13);
    expect(heightfieldVertexHeight(t, -1, -1)).toBeCloseTo(rolling(-1, -1), 2);
    expect(heightfieldVertexHeight(t, 11, 11)).toBeCloseTo(rolling(11, 11), 2);
    expect(t.origin[1]).toBe(Math.min(...[...Array(11).keys()].flatMap((j) => [...Array(11).keys()].map((i) => heightfieldVertexHeight(t, i, j)))));
  });

  it("is the vertex heights at the vertices and bilinear in between", () => {
    const t = tile(20, -10);
    expect(heightfieldGroundHeightAt(t, 23, -7)).toBe(heightfieldVertexHeight(t, 3, 3));
    const h00 = heightfieldVertexHeight(t, 3, 3);
    const h10 = heightfieldVertexHeight(t, 4, 3);
    const h01 = heightfieldVertexHeight(t, 3, 4);
    const h11 = heightfieldVertexHeight(t, 4, 4);
    expect(heightfieldGroundHeightAt(t, 23.5, -6.5)!).toBeCloseTo((h00 + h10 + h01 + h11) / 4, 9);
    expect(heightfieldGroundHeightAt(t, 23.25, -7)!).toBeCloseTo(h00 + (h10 - h00) * 0.25, 9);
  });

  it("covers its footprint's edges and nothing beyond", () => {
    const t = tile(0, 0);
    expect(heightfieldGroundHeightAt(t, 10, 10)).toBe(heightfieldVertexHeight(t, 10, 10));
    expect(heightfieldGroundHeightAt(t, 0, 0)).toBe(heightfieldVertexHeight(t, 0, 0));
    expect(heightfieldGroundHeightAt(t, -0.01, 5)).toBeNull();
    expect(heightfieldGroundHeightAt(t, 5, 10.01)).toBeNull();
  });

  it("is no ground at all when its grid is malformed", () => {
    const t = { ...tile(0, 0), heights: [1, 2, 3] };
    expect(heightfieldGroundHeightAt(t, 5, 5)).toBeNull();
    expect(terrainSurfaceHeightAt(t, 5, 5)).toBeNull();
  });

  it("agrees with its neighbours all along their shared borders", () => {
    const west = tile(0, 0);
    const east = tile(10, 0);
    const south = tile(0, 10);
    for (let t = 0; t <= 10; t += 0.25) {
      expect(heightfieldGroundHeightAt(west, 10, t)).toBe(heightfieldGroundHeightAt(east, 10, t));
      expect(heightfieldGroundHeightAt(west, t, 10)).toBe(heightfieldGroundHeightAt(south, t, 10));
    }
  });
});

describe("heightfield water", () => {
  const basin = (x: number, z: number): number => Math.hypot(x - 5, z - 5) * 0.5 - 1.5;

  it("stands over the ground only where the ground dips beneath it", () => {
    const t = tile(0, 0, { heightAt: basin, water: { level: 0, frozen: false } });
    expect(heightfieldWaterLevelAt(t, 5, 5)).toBe(0);
    expect(heightfieldGroundHeightAt(t, 5, 5)).toBe(-1.5);
    expect(heightfieldSurfaceHeightAt(t, 5, 5)).toBe(-1.5);
    expect(heightfieldWaterLevelAt(t, 0, 0)).toBeNull(); // 5.57 from the centre: dry
  });

  it("is ice to stand on when frozen, with no open water beneath", () => {
    const t = tile(0, 0, { heightAt: basin, water: { level: 0, frozen: true } });
    expect(heightfieldSurfaceHeightAt(t, 5, 5)).toBe(0);
    expect(heightfieldWaterLevelAt(t, 5, 5)).toBeNull();
    expect(heightfieldSurfaceHeightAt(t, 0, 0)).toBeCloseTo(basin(0, 0), 2);
  });

  it("samples through the terrain index, the ice edge holding a body up", () => {
    const sea = (x: number): number => -2 + x * 0.01;
    const open = tile(0, 0, { heightAt: sea, water: { level: 0, frozen: false } });
    const frozen = tile(10, 0, { heightAt: sea, water: { level: 0, frozen: true } });
    const index = new TerrainHeightIndex(10);
    index.add(open);
    index.add(frozen);
    expect(index.sampleWater(5, 5)).toBe(0);
    expect(index.sample(5, 5)).toBeCloseTo(sea(5), 2);
    expect(index.sampleWater(15, 5)).toBeNull();
    expect(index.sample(15, 5)).toBe(0);
    expect(index.sampleWater(10, 5)).toBeNull(); // the shared border: on the ice
    expect(index.sampleWater(50, 50)).toBeNull(); // nothing loaded
    const collision = createWorldCollision([open, frozen], [], 10);
    expect(collision.sampleWaterLevel?.(5, 5)).toBe(0);
  });
});

describe("heightfield footprint sampling", () => {
  it("finds the highest ground under any footprint exactly by its lattice corners", () => {
    const tiles = [tile(0, 0), tile(10, 0), tile(0, 10), tile(10, 10)];
    const collision = createWorldCollision(tiles, [], 10);
    let seed = 7;
    const random = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let n = 0; n < 200; n++) {
      const x = 1 + random() * 17;
      const z = 1 + random() * 17;
      const radius = 0.1 + random() * 0.8;
      const footprint = bodyFootprint(x, z, radius);
      const exact = maxTerrainHeightUnderFootprint(collision, footprint);
      let brute = -Infinity;
      for (let a = 0; a <= 40; a++) {
        for (let b = 0; b <= 40; b++) {
          brute = Math.max(
            brute,
            collision.sampleTerrainHeight(
              footprint.min_x + ((footprint.max_x - footprint.min_x) * a) / 40,
              footprint.min_z + ((footprint.max_z - footprint.min_z) * b) / 40,
            ),
          );
        }
      }
      expect(exact).toBeGreaterThanOrEqual(brute - 1e-9);
    }
  });
});

describe("heightfield cells", () => {
  it("shows sand along the shore and on the bed, rock on steep slopes, its own surface elsewhere", () => {
    const shore = tile(0, 0, {
      heightAt: (x) => x * 0.2 - 0.5,
      water: { level: 0, frozen: false },
    });
    expect(heightfieldCellTerrainType(shore, 0, 0)).toBe("SAND");
    expect(heightfieldCellTerrainType(shore, 3, 0)).toBe("SAND"); // 0.1 above the water
    expect(heightfieldCellTerrainType(shore, 8, 0)).toBe("GRASS");
    const cold = { ...shore, terrain_type: "SNOW" as const };
    expect(heightfieldCellTerrainType(cold, 0, 0)).toBe("GRAVEL");
    const cliff = tile(0, 0, { heightAt: (x) => x * (HEIGHTFIELD_ROCK_CELL_MIN_RISE + 0.1) });
    expect(heightfieldCellTerrainType(cliff, 4, 4)).toBe("STONE");
  });

  it("rests things in the cell holding a level, dry column's lowest ground", () => {
    const gentle = tile(0, 0, { heightAt: (x, z) => 3.2 + x * 0.05 + z * 0.02 });
    expect(heightfieldRestingCellY(gentle, 4, 4)).toBe(3);
    expect(heightfieldRestingCellY(gentle, 10, 4)).toBeNull(); // outside the tile
    const steep = tile(0, 0, { heightAt: (x) => x * 0.8 });
    expect(heightfieldRestingCellY(steep, 4, 4)).toBeNull();
    const flooded = tile(0, 0, {
      heightAt: () => -0.4,
      water: { level: 0, frozen: false },
    });
    expect(heightfieldRestingCellY(flooded, 4, 4)).toBeNull();
    const whole = tile(0, 0, { heightAt: () => 2 });
    expect(heightfieldRestingCellY(whole, 4, 4)).toBe(2);
  });
});
