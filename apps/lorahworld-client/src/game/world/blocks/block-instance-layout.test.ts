import { describe, expect, it } from "bun:test";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { planBlockInstanceLayout } from "./block-instance-layout";

function segment(count: number, x: number): WorldBlockDefinition[] {
  return Array.from({ length: count }, (_, y) => ({
    type: "block" as const,
    block_type: "STONE" as const,
    position: [x, y, 0] as [number, number, number],
  }));
}

describe("planBlockInstanceLayout", () => {
  const a = segment(3, 0);
  const b = segment(2, 10);
  const c = segment(4, 20);

  it("writes everything into a fresh buffer", () => {
    const plan = planBlockInstanceLayout(null, [a, b]);
    expect(plan.layout).toEqual({ segments: [a, b], offsets: [0, 3], count: 5 });
    expect(plan.writes).toEqual([
      { segment: a, offset: 0 },
      { segment: b, offset: 3 },
    ]);
    expect(plan.moves).toEqual([]);
    expect(plan.dirty_from).toBe(0);
    expect(plan.removed).toBe(false);
  });

  it("appends a streamed-in chunk and leaves the rest alone", () => {
    const before = planBlockInstanceLayout(null, [a, b]).layout;
    const plan = planBlockInstanceLayout(before, [a, b, c]);
    expect(plan.writes).toEqual([{ segment: c, offset: 5 }]);
    expect(plan.moves).toEqual([]);
    expect(plan.dirty_from).toBe(5);
    expect(plan.layout.count).toBe(9);
  });

  it("slides the segments after an evicted one down over it", () => {
    const before = planBlockInstanceLayout(null, [a, b, c]).layout;
    const plan = planBlockInstanceLayout(before, [b, c]);
    expect(plan.writes).toEqual([]);
    expect(plan.moves).toEqual([
      { from: 3, to: 0, count: 2 },
      { from: 5, to: 2, count: 4 },
    ]);
    expect(plan.layout).toEqual({ segments: [b, c], offsets: [0, 2], count: 6 });
    expect(plan.dirty_from).toBe(0);
    expect(plan.removed).toBe(true);
  });

  it("keeps the buffer's own order whatever order the segments come in", () => {
    const before = planBlockInstanceLayout(null, [a, b]).layout;
    const plan = planBlockInstanceLayout(before, [c, b, a]);
    expect(plan.layout.segments).toEqual([a, b, c]);
    expect(plan.writes).toEqual([{ segment: c, offset: 5 }]);
  });

  it("has nothing to do for the same segments", () => {
    const before = planBlockInstanceLayout(null, [a, b]).layout;
    const plan = planBlockInstanceLayout(before, [a, b]);
    expect(plan.moves).toEqual([]);
    expect(plan.writes).toEqual([]);
    expect(plan.dirty_from).toBe(plan.layout.count);
  });
});
