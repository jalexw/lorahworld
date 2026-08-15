import { describe, expect, it } from "bun:test";
import { PointerLockLookDeltaFilter } from "./PointerLockLookDeltaFilter";

describe("PointerLockLookDeltaFilter", () => {
  it("applies deltas by default", () => {
    const filter = new PointerLockLookDeltaFilter();
    expect(filter.shouldApplyDelta()).toBe(true);
    expect(filter.shouldApplyDelta()).toBe(true);
  });

  it("drops exactly the first delta after the lock engages", () => {
    const filter = new PointerLockLookDeltaFilter();
    filter.onPointerLockEngaged();
    expect(filter.shouldApplyDelta()).toBe(false);
    expect(filter.shouldApplyDelta()).toBe(true);
    expect(filter.shouldApplyDelta()).toBe(true);
  });

  it("re-arms each time the lock engages again", () => {
    const filter = new PointerLockLookDeltaFilter();
    filter.onPointerLockEngaged();
    expect(filter.shouldApplyDelta()).toBe(false);
    expect(filter.shouldApplyDelta()).toBe(true);
    // Esc released the lock; clicking back in engages it again.
    filter.onPointerLockEngaged();
    expect(filter.shouldApplyDelta()).toBe(false);
    expect(filter.shouldApplyDelta()).toBe(true);
  });
});
