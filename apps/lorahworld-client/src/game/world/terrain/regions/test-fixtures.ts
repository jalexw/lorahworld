// test-fixtures.ts
//
// Terrain pieces for the region tests: rolling or shore heightfield tiles
// with water (open or frozen), a flat sand tile and a stone cliff face, a
// chunk (10 units) a side — and every triangle of a geometry, for
// comparing merges.

import {
  createHeightfieldTerrain,
  type CliffTerrainDefinition,
  type FlatTerrainDefinition,
  type HeightfieldTerrainDefinition,
} from "@lorahworld/common/Terrain";
import type { ITerrainGeometry } from "./piece-geometry";

export const CHUNK = 10;

export function tile(origin_x: number, origin_z: number, opts: { shore?: boolean; frozen?: boolean } = {}): HeightfieldTerrainDefinition {
  return createHeightfieldTerrain({
    id: crypto.randomUUID(),
    terrain_type: "GRASS",
    origin_x,
    origin_z,
    width: CHUNK,
    length: CHUNK,
    // A shore runs down into the water along x; otherwise rolling hills
    heightAt: opts.shore ? (x) => (x - origin_x - 5) * 0.3 : (x, z) => 1 + Math.sin(x * 0.4) + Math.cos(z * 0.3),
    water: { level: 0, frozen: opts.frozen ?? false },
  });
}

export function flat(origin_x: number, origin_z: number): FlatTerrainDefinition {
  return {
    type: "terrain",
    geometry_type: "flat",
    terrain_type: "SAND",
    id: crypto.randomUUID(),
    width: CHUNK,
    length: CHUNK,
    origin: [origin_x, 2, origin_z],
  };
}

export function cliff(origin_x: number, origin_z: number): CliffTerrainDefinition {
  return {
    type: "terrain",
    geometry_type: "cliff",
    terrain_type: "STONE",
    id: crypto.randomUUID(),
    width: CHUNK,
    length: 0,
    origin: [origin_x, 0, origin_z],
    facing: "north",
    // A face two units tall along x
    base_end: 0,
    top_start: 2,
    top_end: 2,
  };
}

/** Every triangle of a geometry as its three vertex positions, under its material. */
export function triangles(geometry: ITerrainGeometry): string[] {
  const found: string[] = [];
  for (const group of geometry.groups) {
    for (let t = group.start; t < group.start + group.count; t += 3) {
      const corners = [0, 1, 2].map((k) => {
        const v = geometry.indices[t + k]!;
        return [...geometry.positions.slice(v * 3, v * 3 + 3)].join(",");
      });
      found.push(`${group.material}|${corners.join("|")}`);
    }
  }
  return found.sort();
}
