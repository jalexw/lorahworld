import { describe, expect, it } from "bun:test";
import { createLifeCellField, lifeCellKey, lifeCellOfKey } from "./life-cell-field";

describe("life cell keys", () => {
  it("round-trip cell indices, negative ones included", () => {
    for (const [cx, cz] of [[0, 0], [-1, 5], [123, -456], [-32000, 31000]] as const) {
      expect(lifeCellOfKey(lifeCellKey(cx, cz))).toEqual([cx, cz]);
    }
    expect(lifeCellKey(1, 2)).not.toBe(lifeCellKey(2, 1));
  });
});

describe("life cell field", () => {
  function countingField(evaluate: (cx: number, cz: number) => string | null | undefined) {
    const calls: string[] = [];
    const field = createLifeCellField<string>({
      cell_size: 4,
      radius: 10,
      evaluate: (cx, cz) => {
        calls.push(`${cx},${cz}`);
        return evaluate(cx, cz);
      },
    });
    return { field, calls };
  }

  it("collects the cells within the radius, each evaluated once", () => {
    const { field, calls } = countingField((cx, cz) => `${cx},${cz}`);
    const cells = field.update(2, 2, 1);
    expect(cells).toContain("0,0");
    expect(cells).toContain("2,0");
    expect(cells).not.toContain("4,0");
    expect(calls.length).toBe(cells.length);
    // Every cell collected has a point within the radius
    for (const cell of cells) {
      const [cx, cz] = cell.split(",").map(Number) as [number, number];
      const nx = Math.max(cx * 4, Math.min(2, cx * 4 + 4));
      const nz = Math.max(cz * 4, Math.min(2, cz * 4 + 4));
      expect(Math.hypot(nx - 2, nz - 2)).toBeLessThanOrEqual(10);
    }
  });

  it("re-collects only on entering another cell, evaluating just the new ring", () => {
    const { field, calls } = countingField((cx, cz) => `${cx},${cz}`);
    const first = field.update(2, 2, 1);
    const before: number = calls.length;
    // Same cell: the same array, nothing evaluated
    expect(field.update(3, 3.5, 1)).toBe(first);
    expect(calls.length).toBe(before);
    // The next cell east: only the newly reached cells are evaluated
    field.update(6, 2, 1);
    expect(calls.length - before).toBeGreaterThan(0);
    expect(calls.length - before).toBeLessThan(before / 2);
  });

  it("leaves out empty cells and remembers them", () => {
    const { field, calls } = countingField((cx) => (cx === 0 ? "here" : null));
    expect(field.update(2, 2, 1).every((cell) => cell === "here")).toBe(true);
    const before: number = calls.length;
    field.update(6, 2, 1);
    field.update(2, 2, 1);
    // Returning to the first cell evaluates nothing new
    expect(calls.slice(before).filter((call) => call.startsWith("0,"))).toEqual([]);
  });

  it("retries cells it could not tell yet when the version changes", () => {
    let loaded = false;
    const { field } = countingField((cx, cz) => (loaded ? `${cx},${cz}` : undefined));
    expect(field.update(2, 2, 1)).toEqual([]);
    loaded = true;
    // Same version: nothing retried
    expect(field.update(2.5, 2, 1)).toEqual([]);
    expect(field.update(2.5, 2, 2).length).toBeGreaterThan(0);
  });

  it("forgets cells far behind once the cache grows", () => {
    const { field } = countingField((cx, cz) => `${cx},${cz}`);
    for (let x = 0; x < 400; x += 4) {
      field.update(x, 0, 1);
    }
    // Bounded by a few times the cells in range, not by the distance walked
    expect(field.cached).toBeLessThan(400);
  });
});
