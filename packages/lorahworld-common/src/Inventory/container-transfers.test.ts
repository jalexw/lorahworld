import { describe, expect, test } from "bun:test";
import { createInventoryItem } from "./createInventoryItem";
import { createEmptyInventorySlots } from "./inventory-slots";
import {
  storeInContainer,
  takeAllFromContainer,
  takeFromContainer,
} from "./container-transfers";

const empty = (length: number) => new Array(length).fill(null);

describe("container transfers", () => {
  test("a take that does not all fit leaves the rest in the chest", () => {
    const inventory = createEmptyInventorySlots().map(() => createInventoryItem("dirt_block", 0, 64));
    inventory[3] = createInventoryItem("arrow", 0, 60);
    const container = [createInventoryItem("arrow", 0, 10), null];
    const result = takeFromContainer(container, inventory, 0, 0);
    expect(result.changed).toBe(true);
    expect(result.inventory[3]?.quantity).toBe(64);
    expect(result.container[0]?.quantity).toBe(6);
  });

  test("storing into a full chest changes nothing", () => {
    const container = [createInventoryItem("dirt_block", 0, 64)];
    const inventory = createEmptyInventorySlots();
    inventory[0] = createInventoryItem("stone_block", 0, 3);
    const result = storeInContainer(container, inventory, 0, 0);
    expect(result.changed).toBe(false);
    expect(result.inventory[0]?.quantity).toBe(3);
  });

  test("stores into the first free slot and keeps a weapon's bound abilities", () => {
    const inventory = createEmptyInventorySlots();
    inventory[1] = { ...createInventoryItem("fire_staff", 0, 1), abilities: ["ember_volley"] };
    const result = storeInContainer(empty(4), inventory, 1, 0);
    expect(result.container[0]?.item_type_id).toBe("fire_staff");
    expect(result.container[0]?.abilities).toEqual(inventory[1]!.abilities);
    expect(result.inventory[1]).toBeNull();
  });

  test("take all moves every stack, and ignores bad slots", () => {
    const container = [createInventoryItem("meat", 0, 2), null, createInventoryItem("honey", 0, 1)];
    const result = takeAllFromContainer(container, createEmptyInventorySlots(), 0);
    expect(result.container).toEqual([null, null, null]);
    expect(result.inventory.filter(Boolean)).toHaveLength(2);
    expect(takeFromContainer(container, createEmptyInventorySlots(), 7, 0).changed).toBe(false);
    expect(takeFromContainer(container, createEmptyInventorySlots(), 1, 0).changed).toBe(false);
  });
});
