import { describe, expect, it } from "bun:test";
import {
  INSTANCE_ALLOCATION_STEP as STEP,
  instanceCapacityFor,
  nextInstanceCapacity,
} from "./instance-capacity";

describe("instance capacity", () => {
  it("allocates whole steps that fit the count", () => {
    expect(instanceCapacityFor(0)).toBe(STEP);
    expect(instanceCapacityFor(STEP)).toBe(STEP);
    expect(instanceCapacityFor(STEP + 1)).toBe(2 * STEP);
  });

  it("grows as soon as the count outgrows the allocation", () => {
    expect(nextInstanceCapacity(0, 10)).toBe(STEP);
    expect(nextInstanceCapacity(STEP, STEP + 1)).toBe(2 * STEP);
  });

  it("does not shrink for a count hovering just under a step", () => {
    // A border crossing streams a column in, eviction drops one: the count
    // goes back and forth across the step
    let capacity = nextInstanceCapacity(0, STEP + 50);
    for (const count of [STEP - 30, STEP + 40, STEP - 20, STEP + 10]) {
      capacity = nextInstanceCapacity(capacity, count);
      expect(capacity).toBe(2 * STEP);
    }
  });

  it("shrinks once the count is well below the allocation", () => {
    expect(nextInstanceCapacity(4 * STEP, STEP + 1)).toBe(2 * STEP);
    // ...and settles there
    expect(nextInstanceCapacity(2 * STEP, STEP + 1)).toBe(2 * STEP);
  });
});
