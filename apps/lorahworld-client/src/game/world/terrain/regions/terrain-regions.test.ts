import { describe, expect, it } from "bun:test";
import {
  createHeightfieldTerrain,
  type CliffTerrainDefinition,
  type FlatTerrainDefinition,
  type HeightfieldTerrainDefinition,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import { buildHeightfieldGeometry } from "../heightfield/heightfield-geometry";
import { buildWaterGeometries } from "../../water/water-geometry";
import { buildTerrainPieceGeometry, terrainPieceGeometry, type ITerrainGeometry } from "./piece-geometry";
import { mergeTerrainGeometries, mergeWaterGeometries } from "./merge-geometry";
import {
  TERRAIN_REGION_CHUNKS,
  groupTerrainByRegion,
  sameTerrainPieces,
  terrainRegionKey,
} from "./terrain-regions";

const CHUNK = 10;

function tile(origin_x: number, origin_z: number, opts: { shore?: boolean; frozen?: boolean } = {}): HeightfieldTerrainDefinition {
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

function flat(origin_x: number, origin_z: number): FlatTerrainDefinition {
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

function cliff(origin_x: number, origin_z: number): CliffTerrainDefinition {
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
function triangles(geometry: ITerrainGeometry): string[] {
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

describe("terrain regions", () => {
  it("group pieces by the region their origin lies in, in the order given", () => {
    const span = CHUNK * TERRAIN_REGION_CHUNKS;
    const a = tile(0, 0);
    const b = tile(span - CHUNK, span - CHUNK);
    const c = tile(span, 0);
    const d = tile(-CHUNK, 0);
    const regions = groupTerrainByRegion([a, c, b, d], CHUNK);
    expect([...regions.keys()]).toEqual(["0,0", "1,0", "-1,0"]);
    expect(regions.get("0,0")).toEqual([a, b]);
    expect(terrainRegionKey(d, CHUNK)).toBe("-1,0");
  });

  it("know a region's pieces are unchanged only when every definition is the same one", () => {
    const [a, b] = [tile(0, 0), tile(10, 0)];
    expect(sameTerrainPieces([a, b], [a, b])).toBe(true);
    expect(sameTerrainPieces([a, b], [a])).toBe(false);
    expect(sameTerrainPieces([a, b], [a, { ...b }])).toBe(false);
  });
});

describe("terrain piece geometry", () => {
  it("draws a heightfield tile as its columns, by surface material", () => {
    const piece = tile(0, 0, { shore: true });
    const built = buildHeightfieldGeometry(piece)!;
    const geometry = buildTerrainPieceGeometry(piece)!;
    expect(geometry.indices).toEqual(built.indices);
    expect(geometry.groups.map((g): string => g.material)).toEqual(
      built.groups.map((g) => `surface:${g.terrain_type}`),
    );
  });

  it("draws a flat tile as one upward quad and a cliff as one double-sided quad", () => {
    const surface = buildTerrainPieceGeometry(flat(20, 30))!;
    expect(surface.groups).toEqual([{ material: "surface:SAND", start: 0, count: 6 }]);
    for (let v = 0; v < 4; v++) {
      expect([...surface.normals.slice(v * 3, v * 3 + 3)]).toEqual([0, 1, 0]);
      expect(surface.positions[v * 3 + 1]).toBe(2);
    }
    const face = buildTerrainPieceGeometry(cliff(0, 0))!;
    expect(face.groups).toEqual([{ material: "cliff:STONE", start: 0, count: 6 }]);
    expect(face.normals[1]).toBeCloseTo(0, 6);
  });

  it("builds each piece once", () => {
    const piece = tile(0, 0);
    expect(terrainPieceGeometry(piece)).toBe(terrainPieceGeometry(piece));
  });
});

describe("merging a region", () => {
  it("keeps every piece's triangles, one group per material", () => {
    const pieces: TerrainDefinition[] = [tile(0, 0, { shore: true }), tile(10, 0), flat(20, 0), cliff(20, 10)];
    const parts = pieces.map((piece) => buildTerrainPieceGeometry(piece)!);
    const merged = mergeTerrainGeometries(parts)!;
    const materials = merged.groups.map((g) => g.material);
    expect(new Set(materials).size).toBe(materials.length);
    expect(materials).toContain("cliff:STONE");
    expect(merged.groups.reduce((sum, g) => sum + g.count, 0)).toBe(merged.indices.length);
    expect(triangles(merged)).toEqual(parts.flatMap(triangles).sort());
    expect(mergeTerrainGeometries([])).toBeNull();
  });

  it("merges the region's water into open water and ice", () => {
    const sheets = [tile(0, 0, { shore: true }), tile(10, 0, { shore: true }), tile(20, 0, { shore: true, frozen: true })]
      .map((piece) => buildWaterGeometries(piece)[0]!);
    const { open, ice } = mergeWaterGeometries(sheets);
    expect(open!.indices.length).toBe(sheets[0]!.indices.length + sheets[1]!.indices.length);
    expect(open!.depths.length).toBe(sheets[0]!.depths.length + sheets[1]!.depths.length);
    // The second sheet's triangles point at its own vertices, after the first's
    const firstVertices = sheets[0]!.depths.length;
    const secondIndices = open!.indices.slice(sheets[0]!.indices.length);
    expect(Math.min(...secondIndices)).toBeGreaterThanOrEqual(firstVertices);
    expect(ice!.indices).toEqual(sheets[2]!.indices);
    expect(mergeWaterGeometries([sheets[0]!]).ice).toBeNull();
  });
});
