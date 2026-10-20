import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import {
  buildHexShellCells,
  createHexShellGeometry,
  icosphereCellCenters,
} from "./barrier-shell-geometry";

describe("barrier shell geometry", () => {
  test("the bubble has 42 cells: twelve pentagons and thirty hexagons", () => {
    expect(icosphereCellCenters()).toHaveLength(42);
    const cells = buildHexShellCells();
    expect(cells.filter((cell) => cell.corners.length === 5)).toHaveLength(12);
    expect(cells.filter((cell) => cell.corners.length === 6)).toHaveLength(30);
    for (const cell of cells) {
      expect(cell.center.length()).toBeCloseTo(1);
      for (const corner of cell.corners) expect(corner.length()).toBeCloseTo(1);
    }
  });

  test("cells leave seams between them rather than overlapping", () => {
    const cells = buildHexShellCells();
    const reachOf = (cell: (typeof cells)[number]): number =>
      Math.max(...cell.corners.map((corner) => corner.angleTo(cell.center)));
    for (const cell of cells) {
      for (const other of cells) {
        if (other === cell) continue;
        // Even corner to corner, two cells never reach into each other's middles
        expect(cell.center.angleTo(other.center)).toBeGreaterThan(reachOf(cell));
      }
    }
  });

  test("one geometry holds every cell, its faces looking outward", () => {
    const geometry = createHexShellGeometry();
    const position = geometry.getAttribute("position");
    expect(position.count).toBe((12 * 5 + 30 * 6) * 3);
    const a = new Vector3();
    const b = new Vector3();
    const c = new Vector3();
    for (let vertex = 0; vertex < position.count; vertex += 3) {
      a.fromBufferAttribute(position, vertex);
      b.fromBufferAttribute(position, vertex + 1);
      c.fromBufferAttribute(position, vertex + 2);
      const facing = b.clone().sub(a).cross(c.clone().sub(a)).dot(a);
      expect(facing).toBeGreaterThan(0);
    }
  });
});
