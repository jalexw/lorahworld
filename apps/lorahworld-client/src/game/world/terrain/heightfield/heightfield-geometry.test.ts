import { describe, expect, it } from "bun:test";
import {
  createHeightfieldTerrain,
  heightfieldCellTerrainType,
  type HeightfieldTerrainDefinition,
} from "@lorahworld/common/Terrain";
import { buildHeightfieldGeometry, heightfieldVertexNormal } from "./heightfield-geometry";

const hills = (x: number, z: number): number => 1 + Math.sin(x * 0.4) * 1.2 + Math.cos(z * 0.3) * 0.8;

function tile(origin_x: number, origin_z: number, heightAt = hills): HeightfieldTerrainDefinition {
  return createHeightfieldTerrain({
    id: crypto.randomUUID(),
    terrain_type: "GRASS",
    origin_x,
    origin_z,
    width: 10,
    length: 10,
    heightAt,
    water: { level: 0, frozen: false },
  });
}

describe("buildHeightfieldGeometry", () => {
  it("draws every block column as two upward-facing triangles", () => {
    const geometry = buildHeightfieldGeometry(tile(0, 0))!;
    expect(geometry.indices.length).toBe(10 * 10 * 6);
    expect(geometry.positions.length).toBe(10 * 10 * 4 * 3);
    const p = geometry.positions;
    for (let t = 0; t < geometry.indices.length; t += 3) {
      const [a, b, c] = [geometry.indices[t]!, geometry.indices[t + 1]!, geometry.indices[t + 2]!];
      const ab = [p[b * 3]! - p[a * 3]!, p[b * 3 + 1]! - p[a * 3 + 1]!, p[b * 3 + 2]! - p[a * 3 + 2]!];
      const ac = [p[c * 3]! - p[a * 3]!, p[c * 3 + 1]! - p[a * 3 + 1]!, p[c * 3 + 2]! - p[a * 3 + 2]!];
      const normal_y = ab[2]! * ac[0]! - ab[0]! * ac[2]!;
      expect(normal_y).toBeGreaterThan(0);
    }
  });

  it("groups the columns by the material they show, covering every column once", () => {
    const shore = tile(0, 0, (x) => x * 0.3 - 1);
    const geometry = buildHeightfieldGeometry(shore)!;
    const types = new Set(geometry.groups.map((group) => group.terrain_type));
    expect(types).toEqual(new Set(["SAND", "GRASS"]));
    expect(geometry.groups.reduce((sum, group) => sum + group.count, 0)).toBe(600);
    const sand = geometry.groups.find((group) => group.terrain_type === "SAND")!;
    let sand_cells = 0;
    for (let j = 0; j < 10; j++) {
      for (let i = 0; i < 10; i++) {
        sand_cells += heightfieldCellTerrainType(shore, i, j) === "SAND" ? 1 : 0;
      }
    }
    expect(sand.count).toBe(sand_cells * 6);
  });

  it("shades a vertex shared by two tiles alike on both, so no seam shows", () => {
    const west = tile(0, 0);
    const east = tile(10, 0);
    for (let j = 0; j <= 10; j++) {
      const a = heightfieldVertexNormal(west, 10, j);
      const b = heightfieldVertexNormal(east, 0, j);
      expect(a[0]).toBeCloseTo(b[0], 12);
      expect(a[1]).toBeCloseTo(b[1], 12);
      expect(a[2]).toBeCloseTo(b[2], 12);
    }
    expect(heightfieldVertexNormal(tile(0, 0, () => 3), 5, 5)).toEqual([0, 1, 0]);
  });

  it("refuses a malformed grid", () => {
    expect(buildHeightfieldGeometry({ ...tile(0, 0), heights: [1] })).toBeNull();
  });
});
