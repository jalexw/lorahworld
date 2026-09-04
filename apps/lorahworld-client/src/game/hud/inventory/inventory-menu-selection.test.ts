import { describe, expect, test } from "bun:test";
import {
  createEmptyInventorySlots,
  createInventoryItem,
} from "@lorahworld/common/Inventory";
import { nextInventoryMenuSelection } from "./inventory-menu-selection";

describe("nextInventoryMenuSelection", () => {
  const slots = createEmptyInventorySlots();
  slots[2] = createInventoryItem("tree_stick");
  slots[7] = createInventoryItem("dirt_block", 0, 3);

  test("clicking a stack with nothing in hand picks it up", () => {
    expect(nextInventoryMenuSelection(null, 2, slots)).toEqual({
      picked: 2,
      move: null,
    });
  });

  test("clicking an empty slot with nothing in hand does nothing", () => {
    expect(nextInventoryMenuSelection(null, 0, slots)).toEqual({
      picked: null,
      move: null,
    });
  });

  test("clicking the picked slot again puts it back", () => {
    expect(nextInventoryMenuSelection(2, 2, slots)).toEqual({
      picked: null,
      move: null,
    });
  });

  test("clicking any other slot completes a move (empty or occupied)", () => {
    expect(nextInventoryMenuSelection(2, 0, slots)).toEqual({
      picked: null,
      move: { from_slot: 2, to_slot: 0 },
    });
    expect(nextInventoryMenuSelection(2, 7, slots)).toEqual({
      picked: null,
      move: { from_slot: 2, to_slot: 7 },
    });
  });
});
