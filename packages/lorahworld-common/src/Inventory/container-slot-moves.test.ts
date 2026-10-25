import { describe, expect, test } from "bun:test";
import { createInventoryItem } from "./createInventoryItem";
import { createEmptyInventorySlots } from "./inventory-slots";
import {
  moveContainerItem,
  storeInContainerAt,
  takeFromContainerInto,
} from "./container-slot-moves";

const empty = (length: number) => new Array(length).fill(null);

describe("container slot moves", () => {
  test("a take puts the stack in the chosen inventory slot, keeping its id", () => {
    const arrows = createInventoryItem("arrow", 0, 12);
    const result = takeFromContainerInto([arrows, null], createEmptyInventorySlots(), 0, 17);
    expect(result.changed).toBe(true);
    expect(result.container).toEqual([null, null]);
    expect(result.inventory[17]).toEqual(arrows);
    expect(result.inventory.filter(Boolean)).toHaveLength(1);
  });

  test("a store onto a different item swaps the two", () => {
    const container = empty(4);
    container[2] = createInventoryItem("meat", 0, 2);
    const inventory = createEmptyInventorySlots();
    inventory[5] = { ...createInventoryItem("fire_staff", 0, 1), abilities: ["ember_volley"] };
    const result = storeInContainerAt(container, inventory, 5, 2);
    expect(result.container[2]).toEqual(inventory[5]);
    expect(result.inventory[5]).toEqual(container[2]);
  });

  test("onto a matching stack it tops it up and leaves the rest behind", () => {
    const container = [createInventoryItem("arrow", 0, 60)];
    const inventory = createEmptyInventorySlots();
    inventory[0] = createInventoryItem("arrow", 0, 10);
    const result = storeInContainerAt(container, inventory, 0, 0);
    expect(result.container[0]?.quantity).toBe(64);
    expect(result.inventory[0]?.quantity).toBe(6);
    // A different dye is not a match: the two swap
    const shirt = { ...createInventoryItem("cloth_shirt", 0, 1), color: "#aa3344" };
    const plain = createInventoryItem("cloth_shirt", 0, 1);
    const swapped = takeFromContainerInto([shirt], [plain], 0, 0);
    expect(swapped.container[0]).toEqual(plain);
    expect(swapped.inventory[0]).toEqual(shirt);
  });

  test("rearranging the container moves, merges and swaps within it", () => {
    const meat = createInventoryItem("meat", 0, 2);
    const honey = createInventoryItem("honey", 0, 1);
    const moved = moveContainerItem([meat, null, honey], 0, 1);
    expect(moved).toEqual({ container: [null, meat, honey], changed: true });
    expect(moveContainerItem([meat, null, honey], 0, 2).container).toEqual([honey, null, meat]);
    const merged = moveContainerItem([meat, createInventoryItem("meat", 0, 3)], 0, 1);
    expect(merged.container[0]).toBeNull();
    expect(merged.container[1]?.quantity).toBe(5);
  });

  test("an empty source, the same slot or a slot past the end changes nothing", () => {
    const container = [createInventoryItem("meat", 0, 2), null];
    const inventory = createEmptyInventorySlots();
    expect(takeFromContainerInto(container, inventory, 1, 0).changed).toBe(false);
    expect(takeFromContainerInto(container, inventory, 0, inventory.length).changed).toBe(false);
    expect(storeInContainerAt(container, inventory, 0, 0).changed).toBe(false);
    expect(moveContainerItem(container, 0, 0).changed).toBe(false);
    const past = moveContainerItem(container, 0, 2);
    expect(past.changed).toBe(false);
    expect(past.container).toHaveLength(2);
  });
});
