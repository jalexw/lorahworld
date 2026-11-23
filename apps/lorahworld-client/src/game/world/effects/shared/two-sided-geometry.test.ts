import { describe, expect, test } from "bun:test";
import { ConeGeometry } from "three";
import { twoSidedGeometry } from "./two-sided-geometry";

describe("twoSidedGeometry", () => {
  test("holds every triangle twice, the copy wound the other way round", () => {
    const cone = new ConeGeometry(1, 1, 8, 1, true);
    const triangles: number = cone.index!.count / 3;
    const both = twoSidedGeometry(cone);
    const positions = both.getAttribute("position");
    expect(positions.count).toBe(triangles * 6);
    // The first triangle's copy: a, c, b
    const at = (vertex: number): number[] => [positions.getX(vertex), positions.getY(vertex), positions.getZ(vertex)];
    const copy: number = triangles * 3;
    expect(at(copy)).toEqual(at(0));
    expect(at(copy + 1)).toEqual(at(2));
    expect(at(copy + 2)).toEqual(at(1));
  });
});
