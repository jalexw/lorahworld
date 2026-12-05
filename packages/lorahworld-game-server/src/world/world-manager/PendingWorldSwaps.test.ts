import { describe, expect, test } from "bun:test";
import PendingWorldSwaps, { PENDING_WORLD_SWAP_TTL_MS } from "./PendingWorldSwaps";

describe("PendingWorldSwaps", () => {
  test("hands a recorded destination to the next join exactly once", () => {
    const swaps = new PendingWorldSwaps();
    swaps.record("u", "dungeon-1", { arrival_position: [1, 2, 3] }, 1_000);
    expect(swaps.isPending("u", 1_000)).toBe(true);
    expect(swaps.take("u", 2_000)).toEqual({
      world_id: "dungeon-1",
      arrival_position: [1, 2, 3],
      expires_at_ms: 1_000 + PENDING_WORLD_SWAP_TTL_MS,
    });
    expect(swaps.take("u", 2_000)).toBeNull();
    expect(swaps.isPending("u", 2_000)).toBe(false);
  });

  test("marks the tutorial's rift out, and leaves unset what was not said", () => {
    const swaps = new PendingWorldSwaps();
    swaps.record("u", "lorahworld", { completes_tutorial: true }, 0);
    swaps.record("v", "lorahworld", { completes_tutorial: false }, 0);
    expect(swaps.take("u", 0)).toEqual({
      world_id: "lorahworld",
      completes_tutorial: true,
      expires_at_ms: PENDING_WORLD_SWAP_TTL_MS,
    });
    expect(swaps.take("v", 0)).toEqual({
      world_id: "lorahworld",
      expires_at_ms: PENDING_WORLD_SWAP_TTL_MS,
    });
  });

  test("lets an expired destination go (and consumes it)", () => {
    const swaps = new PendingWorldSwaps();
    swaps.record("u", "dungeon-1", {}, 0);
    expect(swaps.isPending("u", PENDING_WORLD_SWAP_TTL_MS)).toBe(false);
    expect(swaps.take("u", PENDING_WORLD_SWAP_TTL_MS)).toBeNull();
    swaps.record("u", "dungeon-2", {}, PENDING_WORLD_SWAP_TTL_MS);
    expect(swaps.take("u", PENDING_WORLD_SWAP_TTL_MS)?.world_id).toBe("dungeon-2");
  });
});
