import { beforeEach, describe, expect, test } from "bun:test";
import {
  INVENTORY_CAPACITY,
  createInventoryItem,
} from "@lorahworld/common/Inventory";
import useInventoryStore from "./useInventoryStore";

const initialState = useInventoryStore.getState();

beforeEach(() => {
  useInventoryStore.setState(initialState, true);
});

describe("useInventoryStore", () => {
  test("starts with a full-size hotbar holding weapons and every buildable block", () => {
    const { slots, selectedSlotIndex } = useInventoryStore.getState();
    expect(slots).toHaveLength(INVENTORY_CAPACITY);
    expect(slots[0]?.item_type_id).toBe("tree_stick");
    expect(slots[1]?.item_type_id).toBe("fire_staff");
    expect(slots[2]?.item_type_id).toBe("dirt_block");
    expect(slots[3]?.item_type_id).toBe("sand_block");
    expect(slots[4]?.item_type_id).toBe("stone_block");
    expect(slots[5]?.item_type_id).toBe("wood_block");
    expect(slots[6]?.item_type_id).toBe("leaves_block");
    expect(slots[7]?.item_type_id).toBe("portal_block");
    expect(slots[8]?.item_type_id).toBe("tall_grass");
    expect(slots[9]?.item_type_id).toBe("flower");
    expect(slots.slice(10).every((slot) => slot === null)).toBe(true);
    expect(selectedSlotIndex).toBe(0);
  });

  test("selectSlot equips valid slots and ignores out-of-range indices", () => {
    const { selectSlot } = useInventoryStore.getState();

    selectSlot(4);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(4);

    selectSlot(INVENTORY_CAPACITY);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(4);

    selectSlot(-1);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(4);

    selectSlot(2.5);
    expect(useInventoryStore.getState().selectedSlotIndex).toBe(4);
  });

  test("setSlotItem places and clears items", () => {
    const { setSlotItem } = useInventoryStore.getState();
    const stick = createInventoryItem("tree_stick");

    setSlotItem(3, stick);
    expect(useInventoryStore.getState().slots[3]?.item_id).toBe(stick.item_id);

    setSlotItem(3, null);
    expect(useInventoryStore.getState().slots[3]).toBeNull();

    setSlotItem(INVENTORY_CAPACITY, stick);
    expect(useInventoryStore.getState().slots).toHaveLength(
      INVENTORY_CAPACITY,
    );
  });

  test("the equipped item follows the selected slot", () => {
    const { selectSlot } = useInventoryStore.getState();

    const equippedAt = (): string | null => {
      const state = useInventoryStore.getState();
      return state.slots[state.selectedSlotIndex]?.item_type_id ?? null;
    };

    expect(equippedAt()).toBe("tree_stick");
    selectSlot(1);
    expect(equippedAt()).toBe("fire_staff");
    selectSlot(2);
    expect(equippedAt()).toBe("dirt_block");
    selectSlot(9);
    expect(equippedAt()).toBe("flower");
    useInventoryStore.getState().setSlotItem(9, null);
    expect(equippedAt()).toBeNull();
    selectSlot(0);
    expect(equippedAt()).toBe("tree_stick");
  });
});
