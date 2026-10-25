import { describe, expect, it } from "bun:test";
import {
  forEachCellNear,
  lerpRange,
  rollInRange,
  worldCellRoll,
  worldSlotAt,
  type IWorldCellGrid,
} from "./world-cell-rolls";

const GRID: IWorldCellGrid = { salt: 0x1234, cell_size: 10, slot_seconds: 60 };

describe("world cell rolls", () => {
  it("rolls the same dice for the same world, cell and slot, and different ones elsewhere", () => {
    const a = worldCellRoll(GRID, 99, 3, -2, 7);
    const b = worldCellRoll(GRID, 99, 3, -2, 7);
    expect(a.key).toBe("3,-2,7");
    expect([a.random(), a.random(), a.random()]).toEqual([b.random(), b.random(), b.random()]);
    expect(worldCellRoll(GRID, 99, 3, -2, 8).seed).not.toBe(a.seed);
    expect(worldCellRoll(GRID, 98, 3, -2, 7).seed).not.toBe(a.seed);
    expect(worldCellRoll({ ...GRID, salt: 1 }, 99, 3, -2, 7).seed).not.toBe(a.seed);
  });

  it("cuts the clock into slots", () => {
    expect(worldSlotAt(GRID, 0)).toBe(0);
    expect(worldSlotAt(GRID, 59.9)).toBe(0);
    expect(worldSlotAt(GRID, 60)).toBe(1);
    expect(worldSlotAt(GRID, -1)).toBe(-1);
  });

  it("visits exactly the cells within reach of a point", () => {
    const cells: string[] = [];
    forEachCellNear(GRID, 5, 5, 4, (x, z) => cells.push(`${x},${z}`));
    expect(cells).toEqual(["0,0"]);
    const around: string[] = [];
    forEachCellNear(GRID, 0, 0, 12, (x, z) => around.push(`${x},${z}`));
    expect(around).toContain("-1,-1");
    expect(around).toContain("1,0");
    // The near corner of (1, 1) is 14 away, beyond reach
    expect(around).not.toContain("1,1");
    expect(around).not.toContain("2,0");
  });

  it("maps fractions onto ranges", () => {
    expect(rollInRange(0, [2, 5])).toBe(2);
    expect(rollInRange(0.999, [2, 5])).toBe(5);
    expect(lerpRange(0.5, [4, 8])).toBe(6);
  });
});
