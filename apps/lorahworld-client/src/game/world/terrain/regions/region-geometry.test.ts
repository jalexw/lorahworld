import { describe, expect, it } from "bun:test";
import { BufferAttribute, BufferGeometry } from "three";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { boundingSphereOf } from "./bounding-sphere";
import { mergeTerrainGeometries } from "./merge-geometry";
import { buildTerrainPieceGeometry } from "./piece-geometry";
import {
  buildRegionGeometry,
  regionGeometryTransfers,
  regionPieceGeometry,
} from "./region-geometry";
import { buildRegionMeshes, disposeRegionMeshes } from "./region-meshes";
import { cliff, flat, tile, triangles } from "./test-fixtures";

const REGION: TerrainDefinition[] = [
  tile(0, 0, { shore: true }),
  tile(10, 0, { shore: true }),
  tile(20, 0, { shore: true, frozen: true }),
  tile(0, 10),
  flat(20, 10),
  cliff(20, 20),
];

describe("a region's geometry", () => {
  it("merges the pieces' ground exactly as the merge does", () => {
    const geometry = buildRegionGeometry(REGION);
    const parts = REGION.map((piece) => buildTerrainPieceGeometry(piece)).filter((part) => part !== null);
    expect(triangles(geometry.ground!)).toEqual(triangles(mergeTerrainGeometries(parts)!));
  });

  it("splits the water into open water and an upward-facing sheet of ice", () => {
    const { water, ice } = buildRegionGeometry(REGION);
    expect(water!.depths.length).toBe(water!.positions.length / 3);
    expect(ice!.normals.length).toBe(ice!.positions.length);
    for (let v = 0; v < ice!.normals.length; v += 3) {
      expect([...ice!.normals.slice(v, v + 3)]).toEqual([0, 1, 0]);
    }
    expect(ice!.uvs.length).toBe((ice!.positions.length / 3) * 2);
  });

  it("is null where a region has nothing of a kind", () => {
    const geometry = buildRegionGeometry([flat(0, 0)]);
    expect(geometry.ground).not.toBeNull();
    expect(geometry.water).toBeNull();
    expect(geometry.ice).toBeNull();
    expect(buildRegionGeometry([])).toEqual({ ground: null, water: null, ice: null });
  });

  it("builds each piece once", () => {
    expect(regionPieceGeometry(REGION[0]!)).toBe(regionPieceGeometry(REGION[0]!));
  });

  it("transfers only fresh arrays, never a cached piece's own", () => {
    const geometry = buildRegionGeometry([REGION[0]!]);
    const cached = regionPieceGeometry(REGION[0]!);
    const transfers = regionGeometryTransfers(geometry);
    expect(transfers.length).toBe(4 + 3);
    expect(transfers).not.toContain(cached.ground!.positions.buffer as ArrayBuffer);
    expect(transfers).not.toContain(cached.waters[0]!.positions.buffer as ArrayBuffer);
  });
});

describe("a region's bounding spheres", () => {
  it("match what three.js computes", () => {
    const { ground, water } = buildRegionGeometry(REGION);
    for (const part of [ground!, water!]) {
      const three = new BufferGeometry();
      three.setAttribute("position", new BufferAttribute(part.positions, 3));
      three.computeBoundingSphere();
      const sphere = three.boundingSphere!;
      expect(part.bounds.radius).toBeCloseTo(sphere.radius, 4);
      part.bounds.center.forEach((value, axis) => expect(value).toBeCloseTo(sphere.center.getComponent(axis), 4));
    }
  });

  it("are empty for no vertices", () => {
    expect(boundingSphereOf(new Float32Array(0))).toEqual({ center: [0, 0, 0], radius: 0 });
  });

  it("come with the meshes, so three.js never computes them", () => {
    const meshes = buildRegionMeshes(REGION);
    const { ground } = buildRegionGeometry(REGION);
    expect(meshes.ground!.buffer.boundingSphere!.radius).toBeCloseTo(ground!.bounds.radius, 6);
    expect(meshes.ground!.buffer.groups.length).toBe(meshes.ground!.materials.length);
    expect(meshes.water!.getAttribute("aDepth").itemSize).toBe(1);
    expect(meshes.ice!.getAttribute("normal").count).toBe(meshes.ice!.getAttribute("position").count);
    disposeRegionMeshes(meshes);
  });
});
