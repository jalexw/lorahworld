import { beforeEach, describe, expect, test } from "bun:test";
import usePlayerHeldItemsStore from "./usePlayerHeldItemsStore";

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";

describe("usePlayerHeldItemsStore", () => {
  beforeEach(() => usePlayerHeldItemsStore.getState().clearHeldItems());

  test("mirrors what each player holds, and forgets a player who leaves", () => {
    const store = usePlayerHeldItemsStore.getState();
    store.setPlayerHeldItem(ALICE, "torch");
    store.setPlayerHeldItem(BOB, "iron_sword");
    expect(usePlayerHeldItemsStore.getState().held).toEqual({ [ALICE]: "torch", [BOB]: "iron_sword" });
    store.setPlayerHeldItem(ALICE, null);
    store.removePlayerHeldItem(BOB);
    expect(usePlayerHeldItemsStore.getState().held).toEqual({ [ALICE]: null });
  });

  test("an unchanged hand does not touch the store (nobody re-renders)", () => {
    const store = usePlayerHeldItemsStore.getState();
    store.setPlayerHeldItem(ALICE, "torch");
    const before = usePlayerHeldItemsStore.getState().held;
    store.setPlayerHeldItem(ALICE, "torch");
    store.removePlayerHeldItem(BOB);
    expect(usePlayerHeldItemsStore.getState().held).toBe(before);
  });

  test("a new world session forgets every hand", () => {
    usePlayerHeldItemsStore.getState().setPlayerHeldItem(ALICE, "torch");
    usePlayerHeldItemsStore.getState().clearHeldItems();
    expect(usePlayerHeldItemsStore.getState().held).toEqual({});
  });
});
