import { describe, expect, test } from "bun:test";
import {
  addItemToInventory,
  backpackSlots,
  countItemsOfType,
  createEmptyInventorySlots,
  hotbarSlots,
  moveInventoryItem,
  removeFromInventorySlot,
} from "./inventory-slots";
import { createInventoryItem } from "./createInventoryItem";
import {
  HOTBAR_SLOT_COUNT,
  INVENTORY_CAPACITY,
  isHotbarSlotIndex,
  isValidInventorySlotIndex,
} from "./InventoryCapacity";
import { BULK_ITEM_MAX_STACK_SIZE } from "./item-type-registry";

describe("inventory capacity", () => {
  test("the hotbar is the first row of the inventory", () => {
    expect(HOTBAR_SLOT_COUNT).toBe(10);
    expect(INVENTORY_CAPACITY).toBeGreaterThan(HOTBAR_SLOT_COUNT);
    expect(INVENTORY_CAPACITY % HOTBAR_SLOT_COUNT).toBe(0);
    expect(hotbarSlots(createEmptyInventorySlots())).toHaveLength(HOTBAR_SLOT_COUNT);
    expect(backpackSlots(createEmptyInventorySlots())).toHaveLength(
      INVENTORY_CAPACITY - HOTBAR_SLOT_COUNT,
    );
  });

  test("slot index validation", () => {
    expect(isValidInventorySlotIndex(0)).toBe(true);
    expect(isValidInventorySlotIndex(INVENTORY_CAPACITY - 1)).toBe(true);
    expect(isValidInventorySlotIndex(INVENTORY_CAPACITY)).toBe(false);
    expect(isValidInventorySlotIndex(-1)).toBe(false);
    expect(isValidInventorySlotIndex(1.5)).toBe(false);
    expect(isHotbarSlotIndex(HOTBAR_SLOT_COUNT - 1)).toBe(true);
    expect(isHotbarSlotIndex(HOTBAR_SLOT_COUNT)).toBe(false);
  });
});

describe("addItemToInventory", () => {
  test("opens a fresh stack in the first empty slot", () => {
    const { slots, remaining, changed } = addItemToInventory(
      createEmptyInventorySlots(),
      "dirt_block",
      3,
    );
    expect(changed).toBe(true);
    expect(remaining).toBe(0);
    expect(slots[0]?.item_type_id).toBe("dirt_block");
    expect(slots[0]?.quantity).toBe(3);
    expect(slots.slice(1).every((slot) => slot === null)).toBe(true);
  });

  test("tops up existing stacks before opening new ones, hotbar first", () => {
    const slots = createEmptyInventorySlots();
    slots[HOTBAR_SLOT_COUNT] = createInventoryItem("dirt_block", 0, 60);
    slots[2] = createInventoryItem("dirt_block", 0, 62);
    const result = addItemToInventory(slots, "dirt_block", 5);
    expect(result.slots[2]?.quantity).toBe(BULK_ITEM_MAX_STACK_SIZE);
    expect(result.slots[HOTBAR_SLOT_COUNT]?.quantity).toBe(63);
    expect(result.remaining).toBe(0);
    // Nothing spilled into a new slot
    expect(result.slots[0]).toBeNull();
  });

  test("reports what did not fit when the inventory is full", () => {
    const slots = createEmptyInventorySlots().map(() =>
      createInventoryItem("stone_block", 0, BULK_ITEM_MAX_STACK_SIZE),
    );
    const result = addItemToInventory(slots, "dirt_block", 2);
    expect(result.changed).toBe(false);
    expect(result.remaining).toBe(2);
  });

  test("tools never stack", () => {
    const slots = createEmptyInventorySlots();
    slots[0] = createInventoryItem("tree_stick");
    const result = addItemToInventory(slots, "tree_stick", 2);
    expect(result.slots[0]?.quantity).toBe(1);
    expect(result.slots[1]?.quantity).toBe(1);
    expect(result.slots[2]?.quantity).toBe(1);
    expect(result.remaining).toBe(0);
  });

  test("never mutates its input", () => {
    const slots = createEmptyInventorySlots();
    addItemToInventory(slots, "dirt_block", 1);
    expect(slots.every((slot) => slot === null)).toBe(true);
  });
});

describe("moveInventoryItem", () => {
  test("moves a stack into an empty slot", () => {
    const slots = createEmptyInventorySlots();
    const stick = createInventoryItem("tree_stick");
    slots[0] = stick;
    const moved = moveInventoryItem(slots, 0, 15);
    expect(moved[0]).toBeNull();
    expect(moved[15]?.item_id).toBe(stick.item_id);
  });

  test("swaps unrelated stacks", () => {
    const slots = createEmptyInventorySlots();
    slots[0] = createInventoryItem("tree_stick");
    slots[1] = createInventoryItem("fire_staff");
    const moved = moveInventoryItem(slots, 0, 1);
    expect(moved[0]?.item_type_id).toBe("fire_staff");
    expect(moved[1]?.item_type_id).toBe("tree_stick");
  });

  test("merges same-type stacks and leaves the overflow behind", () => {
    const slots = createEmptyInventorySlots();
    slots[0] = createInventoryItem("dirt_block", 0, 10);
    slots[1] = createInventoryItem("dirt_block", 0, 60);
    const moved = moveInventoryItem(slots, 0, 1);
    expect(moved[1]?.quantity).toBe(BULK_ITEM_MAX_STACK_SIZE);
    expect(moved[0]?.quantity).toBe(6);
    const merged = moveInventoryItem(moved, 0, 5);
    expect(merged[0]).toBeNull();
    expect(merged[5]?.quantity).toBe(6);
  });

  test("swaps two full stacks of the same type", () => {
    const slots = createEmptyInventorySlots();
    const a = createInventoryItem("dirt_block", 0, BULK_ITEM_MAX_STACK_SIZE);
    const b = createInventoryItem("dirt_block", 0, BULK_ITEM_MAX_STACK_SIZE);
    slots[0] = a;
    slots[1] = b;
    const moved = moveInventoryItem(slots, 0, 1);
    expect(moved[0]?.item_id).toBe(b.item_id);
    expect(moved[1]?.item_id).toBe(a.item_id);
  });

  test("is a no-op for empty sources, same slot, or invalid indices", () => {
    const slots = createEmptyInventorySlots();
    slots[3] = createInventoryItem("tree_stick");
    expect(moveInventoryItem(slots, 0, 1)).toEqual(slots);
    expect(moveInventoryItem(slots, 3, 3)).toEqual(slots);
    expect(moveInventoryItem(slots, 3, INVENTORY_CAPACITY)).toEqual(slots);
    expect(moveInventoryItem(slots, -1, 3)).toEqual(slots);
  });
});

describe("removeFromInventorySlot", () => {
  test("takes the whole stack by default", () => {
    const slots = createEmptyInventorySlots();
    const dirt = createInventoryItem("dirt_block", 0, 5);
    slots[4] = dirt;
    const { slots: next, removed } = removeFromInventorySlot(slots, 4);
    expect(next[4]).toBeNull();
    expect(removed?.item_id).toBe(dirt.item_id);
    expect(removed?.quantity).toBe(5);
  });

  test("splits off a partial take as its own stack", () => {
    const slots = createEmptyInventorySlots();
    slots[4] = createInventoryItem("dirt_block", 0, 5);
    const { slots: next, removed } = removeFromInventorySlot(slots, 4, 2);
    expect(next[4]?.quantity).toBe(3);
    expect(removed?.quantity).toBe(2);
    expect(removed?.item_id).not.toBe(next[4]?.item_id);
  });

  test("returns nothing for empty or invalid slots", () => {
    const slots = createEmptyInventorySlots();
    expect(removeFromInventorySlot(slots, 0).removed).toBeNull();
    expect(removeFromInventorySlot(slots, INVENTORY_CAPACITY).removed).toBeNull();
  });
});

describe("countItemsOfType", () => {
  test("sums every stack of the type", () => {
    const slots = createEmptyInventorySlots();
    slots[0] = createInventoryItem("dirt_block", 0, 5);
    slots[12] = createInventoryItem("dirt_block", 0, 7);
    slots[1] = createInventoryItem("sand_block", 0, 9);
    expect(countItemsOfType(slots, "dirt_block")).toBe(12);
    expect(countItemsOfType(slots, "stone_block")).toBe(0);
  });
});
