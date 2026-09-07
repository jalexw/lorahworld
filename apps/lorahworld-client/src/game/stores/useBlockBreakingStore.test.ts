import { beforeEach, describe, expect, test } from "bun:test";
import useBlockBreakingStore, {
  BLOCK_CRACK_STAGE_COUNT,
  blockBreakingProgress,
  crackStageForProgress,
  getBreakingCellKey,
} from "./useBlockBreakingStore";

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

describe("blockBreakingProgress", () => {
  test("runs from 0 at the start to 1 at the duration and holds there", () => {
    const entry = { started_at_ms: 1_000, duration_ms: 2_000 };
    expect(blockBreakingProgress(entry, 1_000)).toBe(0);
    expect(blockBreakingProgress(entry, 2_000)).toBeCloseTo(0.5);
    expect(blockBreakingProgress(entry, 3_000)).toBe(1);
    expect(blockBreakingProgress(entry, 9_000)).toBe(1);
    // Never negative before the start (a clock skew never shows a "negative crack")
    expect(blockBreakingProgress(entry, 0)).toBe(0);
  });

  test("an instant break is complete from the start", () => {
    expect(blockBreakingProgress({ started_at_ms: 5, duration_ms: 0 }, 5)).toBe(1);
  });
});

describe("crackStageForProgress", () => {
  test("shows the first stage as soon as breaking begins and the last just before it ends", () => {
    expect(crackStageForProgress(0)).toBe(0);
    expect(crackStageForProgress(0.05)).toBe(0);
    expect(crackStageForProgress(0.5)).toBe(BLOCK_CRACK_STAGE_COUNT / 2);
    expect(crackStageForProgress(0.95)).toBe(BLOCK_CRACK_STAGE_COUNT - 1);
    expect(crackStageForProgress(1)).toBe(BLOCK_CRACK_STAGE_COUNT - 1);
  });

  test("never steps backwards as progress grows", () => {
    let last = -1;
    for (let progress = 0; progress <= 1; progress += 0.01) {
      const stage = crackStageForProgress(progress);
      expect(stage).toBeGreaterThanOrEqual(last);
      last = stage;
    }
    expect(last).toBe(BLOCK_CRACK_STAGE_COUNT - 1);
  });

  test("rejects a non-finite progress", () => {
    expect(() => crackStageForProgress(Number.NaN)).toThrow(RangeError);
  });
});

describe("useBlockBreakingStore", () => {
  beforeEach(() => {
    useBlockBreakingStore.getState().clearAll();
  });

  test("one block per player: a new start replaces the old one", () => {
    const store = useBlockBreakingStore.getState();
    store.startBreaking(UID, [1, 2, 3], 750, 100);
    expect(getBreakingCellKey(UID)).toBe("1,2,3");
    store.startBreaking(UID, [4, 5, 6], 500, 200);
    expect(getBreakingCellKey(UID)).toBe("4,5,6");
    expect(useBlockBreakingStore.getState().breaking[UID]).toEqual({
      position: [4, 5, 6],
      started_at_ms: 200,
      duration_ms: 500,
    });
  });

  test("stopping clears only that player's block", () => {
    const store = useBlockBreakingStore.getState();
    store.startBreaking(UID, [1, 2, 3], 750, 100);
    store.startBreaking(OTHER, [1, 2, 3], 750, 100);
    store.stopBreaking(UID);
    expect(getBreakingCellKey(UID)).toBeNull();
    expect(getBreakingCellKey(OTHER)).toBe("1,2,3");
    // Stopping again is a no-op that keeps the state object stable
    const before = useBlockBreakingStore.getState().breaking;
    store.stopBreaking(UID);
    expect(useBlockBreakingStore.getState().breaking).toBe(before);
  });

  test("a broken block clears everyone breaking it", () => {
    const store = useBlockBreakingStore.getState();
    store.startBreaking(UID, [1, 2, 3], 750, 100);
    store.startBreaking(OTHER, [1, 2, 3], 750, 100);
    store.clearBreakingAtCell([9, 9, 9]);
    expect(Object.keys(useBlockBreakingStore.getState().breaking)).toHaveLength(2);
    store.clearBreakingAtCell([1, 2, 3]);
    expect(useBlockBreakingStore.getState().breaking).toEqual({});
  });
});
