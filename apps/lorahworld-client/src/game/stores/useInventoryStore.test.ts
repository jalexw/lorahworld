import { beforeEach, describe, expect, test } from "bun:test";
import {
  HOTBAR_SLOT_COUNT,
  INVENTORY_CAPACITY,
  createEmptyInventorySlots,
  createInventoryItem,
} from "@lorahworld/common/Inventory";
import useInventoryStore from "./useInventoryStore";

const initialState = useInventoryStore.getState();

beforeEach(() => {
  useInventoryStore.setState(initialState, true);
});

describe("useInventoryStore", () => {
  test("starts empty and unsynced: items come from the server, not the character sheet", () => {
    const { slots, selectedSlotIndex, synced } = useInventoryStore.getState();
    expect(slots).toHaveLength(INVENTORY_CAPACITY);
    expect(slots.every((slot) => slot === null)).toBe(true);
    expect(selectedSlotIndex).toBe(0);
    expect(synced).toBe(false);
  });

  test("selectSlot equips hotbar slots only and ignores out-of-range indices", () => {
    const { selectSlot } = useInventoryStore.getState();

    selectSlot(4);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(4);

    selectSlot(HOTBAR_SLOT_COUNT);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(4);

    selectSlot(-1);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(4);

    selectSlot(2.5);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(4);
  });

  test("setSlots mirrors a server snapshot and marks the inventory synced", () => {
    const snapshot = createEmptyInventorySlots();
    const stick = createInventoryItem("tree_stick");
    const dirt = createInventoryItem("dirt_block", 0, 12);
    snapshot[3] = stick;
    snapshot[HOTBAR_SLOT_COUNT + 2] = dirt;

    useInventoryStore.getState().setSlots(snapshot);
    const state = useInventoryStore.getState();
    expect(state.synced).toBe(true);
    expect(state.slots[3]?.item_id).toBe(stick.item_id);
    expect(state.slots[HOTBAR_SLOT_COUNT + 2]?.quantity).toBe(12);
    // A copy, not the caller's array
    snapshot[3] = null;
    expect(useInventoryStore.getState().slots[3]?.item_id).toBe(stick.item_id);
  });

  test("setSlots rejects snapshots of the wrong size", () => {
    useInventoryStore.getState().setSlots([createInventoryItem("tree_stick")]);
    expect(useInventoryStore.getState().synced).toBe(false);
    expect(useInventoryStore.getState().slots).toHaveLength(INVENTORY_CAPACITY);
  });

  test("the equipped item follows the selected slot and clearInventory empties it", () => {
    const snapshot = createEmptyInventorySlots();
    snapshot[0] = createInventoryItem("tree_stick");
    snapshot[1] = createInventoryItem("fire_staff");
    useInventoryStore.getState().setSlots(snapshot);

    const equippedAt = (): string | null => {
      const state = useInventoryStore.getState();
      return state.slots[state.selectedSlotIndex]?.item_type_id ?? null;
    };

    expect(equippedAt()).toBe("tree_stick");
    useInventoryStore.getState().selectSlot(1);
    expect(equippedAt()).toBe("fire_staff");
    useInventoryStore.getState().selectSlot(2);
    expect(equippedAt()).toBeNull();

    useInventoryStore.getState().clearInventory();
    useInventoryStore.getState().selectSlot(0);
    expect(equippedAt()).toBeNull();
    expect(useInventoryStore.getState().synced).toBe(false);
  });
});
