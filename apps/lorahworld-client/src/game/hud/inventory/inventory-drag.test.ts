import { describe, expect, test } from "bun:test";
import {
  createEmptyInventorySlots,
  createInventoryItem,
} from "@lorahworld/common/Inventory";
import { createEmptyEquipment } from "@lorahworld/common/Equipment";
import {
  INVENTORY_DRAG_THRESHOLD_PX,
  hasPassedDragThreshold,
  isSameInventoryDragEndpoint,
  parseInventoryDragEndpoint,
  resolveInventoryDrop,
} from "./inventory-drag";

describe("hasPassedDragThreshold", () => {
  test("a press becomes a drag only once it travels the threshold", () => {
    const start = { x: 100, y: 100 };
    expect(hasPassedDragThreshold(start, start)).toBe(false);
    expect(hasPassedDragThreshold(start, { x: 102, y: 102 })).toBe(false);
    expect(
      hasPassedDragThreshold(start, { x: 100 + INVENTORY_DRAG_THRESHOLD_PX, y: 100 }),
    ).toBe(true);
    expect(hasPassedDragThreshold(start, { x: 90, y: 95 })).toBe(true);
  });
});

describe("parseInventoryDragEndpoint", () => {
  test("reads an inventory or equipment slot from data attributes", () => {
    expect(parseInventoryDragEndpoint({ inventorySlot: "12" })).toEqual({
      kind: "inventory",
      slot: 12,
    });
    expect(parseInventoryDragEndpoint({ equipmentSlot: "torso" })).toEqual({
      kind: "equipment",
      slot: "torso",
    });
    expect(parseInventoryDragEndpoint({ chestSlot: "3" })).toEqual({
      kind: "chest",
      slot: 3,
    });
  });

  test("anything else is no slot", () => {
    expect(parseInventoryDragEndpoint({})).toBeNull();
    expect(parseInventoryDragEndpoint({ inventorySlot: "-1" })).toBeNull();
    expect(parseInventoryDragEndpoint({ inventorySlot: "999" })).toBeNull();
    expect(parseInventoryDragEndpoint({ inventorySlot: "1.5" })).toBeNull();
    expect(parseInventoryDragEndpoint({ inventorySlot: "" })).toBeNull();
    expect(parseInventoryDragEndpoint({ equipmentSlot: "tail" })).toBeNull();
    expect(parseInventoryDragEndpoint({ chestSlot: "-2" })).toBeNull();
    expect(parseInventoryDragEndpoint({ chestSlot: "x" })).toBeNull();
  });
});

describe("isSameInventoryDragEndpoint", () => {
  test("compares kind and slot", () => {
    expect(
      isSameInventoryDragEndpoint({ kind: "inventory", slot: 1 }, { kind: "inventory", slot: 1 }),
    ).toBe(true);
    expect(
      isSameInventoryDragEndpoint({ kind: "inventory", slot: 1 }, { kind: "inventory", slot: 2 }),
    ).toBe(false);
    expect(isSameInventoryDragEndpoint(null, null)).toBe(true);
    expect(isSameInventoryDragEndpoint({ kind: "equipment", slot: "head" }, null)).toBe(false);
  });
});

describe("resolveInventoryDrop", () => {
  const slots = createEmptyInventorySlots();
  slots[2] = createInventoryItem("tree_stick");
  slots[7] = createInventoryItem("dirt_block", 0, 3);
  slots[9] = createInventoryItem("straw_hat");
  slots[11] = createInventoryItem("cloth_shirt");
  const equipment = createEmptyEquipment();
  equipment.torso = createInventoryItem("leather_tunic");

  test("a stack dropped on another slot moves there (empty or occupied)", () => {
    const from = { kind: "inventory", slot: 2 } as const;
    expect(resolveInventoryDrop(from, { kind: "inventory", slot: 0 }, slots, equipment)).toEqual({
      kind: "move",
      from_slot: 2,
      to_slot: 0,
    });
    expect(resolveInventoryDrop(from, { kind: "inventory", slot: 7 }, slots, equipment)).toEqual({
      kind: "move",
      from_slot: 2,
      to_slot: 7,
    });
  });

  test("dropping back where it came from, nowhere, or from an empty slot does nothing", () => {
    const from = { kind: "inventory", slot: 2 } as const;
    expect(resolveInventoryDrop(from, from, slots, equipment)).toBeNull();
    expect(resolveInventoryDrop(from, null, slots, equipment)).toBeNull();
    expect(
      resolveInventoryDrop({ kind: "inventory", slot: 0 }, { kind: "inventory", slot: 2 }, slots, equipment),
    ).toBeNull();
  });

  test("a wearable dropped on its equipment slot is put on, and on no other", () => {
    const hat = { kind: "inventory", slot: 9 } as const;
    expect(resolveInventoryDrop(hat, { kind: "equipment", slot: "head" }, slots, equipment)).toEqual({
      kind: "equip",
      inventory_slot: 9,
    });
    expect(
      resolveInventoryDrop(hat, { kind: "equipment", slot: "feet" }, slots, equipment),
    ).toBeNull();
    expect(
      resolveInventoryDrop({ kind: "inventory", slot: 7 }, { kind: "equipment", slot: "head" }, slots, equipment),
    ).toBeNull();
  });

  test("a worn item dropped on an empty slot is taken off into it", () => {
    expect(
      resolveInventoryDrop({ kind: "equipment", slot: "torso" }, { kind: "inventory", slot: 0 }, slots, equipment),
    ).toEqual({ kind: "unequip", equipment_slot: "torso", to_slot: 0 });
  });

  test("a worn item dropped on a wearable for its slot swaps with it", () => {
    expect(
      resolveInventoryDrop({ kind: "equipment", slot: "torso" }, { kind: "inventory", slot: 11 }, slots, equipment),
    ).toEqual({ kind: "equip", inventory_slot: 11 });
  });

  test("a worn item goes nowhere else", () => {
    const torso = { kind: "equipment", slot: "torso" } as const;
    expect(resolveInventoryDrop(torso, { kind: "inventory", slot: 2 }, slots, equipment)).toBeNull();
    expect(resolveInventoryDrop(torso, { kind: "inventory", slot: 9 }, slots, equipment)).toBeNull();
    expect(resolveInventoryDrop(torso, { kind: "equipment", slot: "legs" }, slots, equipment)).toBeNull();
    expect(
      resolveInventoryDrop({ kind: "equipment", slot: "head" }, { kind: "inventory", slot: 0 }, slots, equipment),
    ).toBeNull();
    expect(resolveInventoryDrop(torso, { kind: "inventory", slot: 0 }, slots, undefined)).toBeNull();
  });
});
