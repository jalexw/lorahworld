import { describe, expect, test } from "bun:test";
import {
  HELD_ITEM_SWAP_DURATION_MS,
  HELD_ITEM_SWAP_HANDOFF,
  beginHeldItemSwap,
  getHeldItemSwapHandoffAtMs,
  getHeldItemSwapPose,
  getHeldItemSwapProgress,
  getHeldItemSwapShownItem,
  isHeldItemSwapFinished,
  type HeldItemSwap,
} from "./heldItemSwap";

const T0 = 10_000;

function swapAtProgress(
  swap: HeldItemSwap,
  progress: number,
): { nowMs: number; progress: number } {
  return {
    nowMs: swap.startedAtMs + progress * HELD_ITEM_SWAP_DURATION_MS,
    progress,
  };
}

describe("getHeldItemSwapPose", () => {
  test("the item is fully in hand at both ends of the swap", () => {
    for (const progress of [0, 1]) {
      const pose = getHeldItemSwapPose(progress);
      expect(pose.scale).toBeCloseTo(1, 10);
      expect(pose.pocketDrop).toBeCloseTo(0, 10);
      expect(pose.tuckRadians).toBeCloseTo(0, 10);
    }
  });

  test("the item is gone, and deepest in the pocket, at the handoff", () => {
    const pose = getHeldItemSwapPose(HELD_ITEM_SWAP_HANDOFF);
    expect(pose.scale).toBeCloseTo(0, 10);
    expect(pose.pocketDrop).toBeGreaterThan(0);
    expect(pose.tuckRadians).toBeGreaterThan(0);
  });

  test("shrinks monotonically into the pocket, then grows back out", () => {
    let previous = getHeldItemSwapPose(0);
    for (let step = 1; step <= 10; step++) {
      const pose = getHeldItemSwapPose((step / 10) * HELD_ITEM_SWAP_HANDOFF);
      expect(pose.scale).toBeLessThanOrEqual(previous.scale);
      expect(pose.pocketDrop).toBeGreaterThanOrEqual(previous.pocketDrop);
      previous = pose;
    }
    for (let step = 1; step <= 10; step++) {
      const pose = getHeldItemSwapPose(
        HELD_ITEM_SWAP_HANDOFF + (step / 10) * (1 - HELD_ITEM_SWAP_HANDOFF),
      );
      expect(pose.scale).toBeGreaterThanOrEqual(previous.scale);
      expect(pose.pocketDrop).toBeLessThanOrEqual(previous.pocketDrop);
      previous = pose;
    }
  });

  test("the draw mirrors the stow around the handoff", () => {
    for (const offset of [0.1, 0.25, 0.4]) {
      const stow = getHeldItemSwapPose(HELD_ITEM_SWAP_HANDOFF - offset);
      const draw = getHeldItemSwapPose(HELD_ITEM_SWAP_HANDOFF + offset);
      expect(draw.scale).toBeCloseTo(stow.scale, 10);
      expect(draw.pocketDrop).toBeCloseTo(stow.pocketDrop, 10);
    }
  });

  test("progress outside [0, 1] clamps to the in-hand pose", () => {
    for (const progress of [-0.5, 1.5]) {
      expect(getHeldItemSwapPose(progress).scale).toBeCloseTo(1, 10);
    }
  });
});

describe("getHeldItemSwapProgress", () => {
  test("runs from 0 at the start to 1 after the duration, clamped", () => {
    const swap: HeldItemSwap = {
      outgoing: "tree_stick",
      incoming: "fire_staff",
      startedAtMs: T0,
    };
    expect(getHeldItemSwapProgress(swap, T0 - 50)).toBe(0);
    expect(getHeldItemSwapProgress(swap, T0)).toBe(0);
    expect(
      getHeldItemSwapProgress(swap, T0 + HELD_ITEM_SWAP_DURATION_MS / 4),
    ).toBeCloseTo(0.25);
    expect(
      getHeldItemSwapProgress(swap, T0 + HELD_ITEM_SWAP_DURATION_MS * 2),
    ).toBe(1);
    expect(isHeldItemSwapFinished(swap, T0 + HELD_ITEM_SWAP_DURATION_MS)).toBe(
      true,
    );
    expect(isHeldItemSwapFinished(swap, T0 + 1)).toBe(false);
  });
});

describe("getHeldItemSwapShownItem", () => {
  test("shows the outgoing item until the handoff, then the incoming one", () => {
    const swap: HeldItemSwap = {
      outgoing: "tree_stick",
      incoming: "fire_staff",
      startedAtMs: T0,
    };
    expect(getHeldItemSwapShownItem(swap, 0)).toBe("tree_stick");
    expect(getHeldItemSwapShownItem(swap, HELD_ITEM_SWAP_HANDOFF - 0.01)).toBe(
      "tree_stick",
    );
    expect(getHeldItemSwapShownItem(swap, HELD_ITEM_SWAP_HANDOFF)).toBe(
      "fire_staff",
    );
    expect(getHeldItemSwapShownItem(swap, 1)).toBe("fire_staff");
  });
});

describe("getHeldItemSwapHandoffAtMs", () => {
  test("is the instant the shown item switches to the incoming one", () => {
    const swap = beginHeldItemSwap({
      current: null,
      held: "tree_stick",
      incoming: "fire_staff",
      nowMs: T0,
    });
    const handoffAt: number = getHeldItemSwapHandoffAtMs(swap);
    expect(handoffAt).toBeGreaterThan(T0);
    expect(
      getHeldItemSwapShownItem(swap, getHeldItemSwapProgress(swap, handoffAt - 1)),
    ).toBe("tree_stick");
    expect(
      getHeldItemSwapShownItem(swap, getHeldItemSwapProgress(swap, handoffAt)),
    ).toBe("fire_staff");
  });

  test("a draw into an empty hand hands off right away", () => {
    const swap = beginHeldItemSwap({
      current: null,
      held: null,
      incoming: "dirt_block",
      nowMs: T0,
    });
    expect(getHeldItemSwapHandoffAtMs(swap)).toBeCloseTo(T0);
  });

  test("interrupting a draw schedules a fresh handoff in the future", () => {
    const first = beginHeldItemSwap({
      current: null,
      held: "tree_stick",
      incoming: "fire_staff",
      nowMs: T0,
    });
    const { nowMs } = swapAtProgress(first, 0.8);
    expect(getHeldItemSwapHandoffAtMs(first)).toBeLessThan(nowMs);
    const next = beginHeldItemSwap({
      current: first,
      held: "fire_staff",
      incoming: "sand_block",
      nowMs,
    });
    expect(getHeldItemSwapHandoffAtMs(next)).toBeGreaterThan(nowMs);
  });
});

describe("beginHeldItemSwap", () => {
  test("stows the held item from the start when nothing is in flight", () => {
    const swap = beginHeldItemSwap({
      current: null,
      held: "tree_stick",
      incoming: "fire_staff",
      nowMs: T0,
    });
    expect(swap.outgoing).toBe("tree_stick");
    expect(swap.incoming).toBe("fire_staff");
    expect(getHeldItemSwapProgress(swap, T0)).toBe(0);
    expect(getHeldItemSwapShownItem(swap, 0)).toBe("tree_stick");
  });

  test("skips the stow when the hand is empty, drawing right away", () => {
    const swap = beginHeldItemSwap({
      current: null,
      held: null,
      incoming: "dirt_block",
      nowMs: T0,
    });
    expect(swap.outgoing).toBeNull();
    const progress = getHeldItemSwapProgress(swap, T0);
    expect(progress).toBeCloseTo(HELD_ITEM_SWAP_HANDOFF);
    expect(getHeldItemSwapShownItem(swap, progress)).toBe("dirt_block");
    expect(getHeldItemSwapPose(progress).scale).toBeCloseTo(0, 10);
  });

  test("stowing into an empty slot ends with nothing in hand", () => {
    const swap = beginHeldItemSwap({
      current: null,
      held: "tree_stick",
      incoming: null,
      nowMs: T0,
    });
    expect(getHeldItemSwapShownItem(swap, 0)).toBe("tree_stick");
    expect(getHeldItemSwapShownItem(swap, 1)).toBeNull();
  });

  test("a finished swap counts as nothing in flight", () => {
    const finished = beginHeldItemSwap({
      current: null,
      held: "tree_stick",
      incoming: "fire_staff",
      nowMs: T0,
    });
    const later: number = T0 + HELD_ITEM_SWAP_DURATION_MS * 3;
    const next = beginHeldItemSwap({
      current: finished,
      held: "fire_staff",
      incoming: "stone_block",
      nowMs: later,
    });
    expect(next.outgoing).toBe("fire_staff");
    expect(getHeldItemSwapProgress(next, later)).toBe(0);
  });

  test("interrupting a stow keeps stowing the same item at the same size", () => {
    const first = beginHeldItemSwap({
      current: null,
      held: "tree_stick",
      incoming: "fire_staff",
      nowMs: T0,
    });
    const { nowMs, progress } = swapAtProgress(first, 0.3);
    const next = beginHeldItemSwap({
      current: first,
      held: "tree_stick",
      incoming: "sand_block",
      nowMs,
    });
    expect(next.outgoing).toBe("tree_stick");
    expect(next.incoming).toBe("sand_block");
    expect(getHeldItemSwapProgress(next, nowMs)).toBeCloseTo(progress);
    expect(getHeldItemSwapPose(getHeldItemSwapProgress(next, nowMs)).scale).toBeCloseTo(
      getHeldItemSwapPose(progress).scale,
    );
  });

  test("interrupting a draw sends the half-drawn item back without a pop", () => {
    const first = beginHeldItemSwap({
      current: null,
      held: "tree_stick",
      incoming: "fire_staff",
      nowMs: T0,
    });
    const { nowMs, progress } = swapAtProgress(first, 0.8);
    const scaleBefore: number = getHeldItemSwapPose(progress).scale;

    const next = beginHeldItemSwap({
      current: first,
      held: "fire_staff",
      incoming: "sand_block",
      nowMs,
    });
    // The staff — the item on screen — is what gets stowed now
    expect(next.outgoing).toBe("fire_staff");
    expect(next.incoming).toBe("sand_block");
    const resumed: number = getHeldItemSwapProgress(next, nowMs);
    expect(resumed).toBeLessThan(HELD_ITEM_SWAP_HANDOFF);
    expect(getHeldItemSwapShownItem(next, resumed)).toBe("fire_staff");
    expect(getHeldItemSwapPose(resumed).scale).toBeCloseTo(scaleBefore, 10);
  });
});
