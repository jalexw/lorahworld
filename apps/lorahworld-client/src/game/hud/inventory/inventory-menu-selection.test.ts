import { describe, expect, test } from "bun:test";
import {
  createEmptyInventorySlots,
  createInventoryItem,
} from "@lorahworld/common/Inventory";
import { getDyeDefinition } from "@lorahworld/common/Dyes";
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

describe("dyeing by click", () => {
  const dyeSlots = [
    createInventoryItem("red_dye", 0, 3),
    createInventoryItem("knit_cap", 0, 1),
    createInventoryItem("iron_helmet", 0, 1),
    { ...createInventoryItem("cloth_shirt", 0, 1), color: getDyeDefinition("red").color },
    ...new Array(36).fill(null),
  ];

  test("a dye in hand clicked on a garment that takes it dyes it and stays in hand", () => {
    expect(nextInventoryMenuSelection(0, 1, dyeSlots)).toEqual({
      picked: 0,
      move: null,
      dye: { kind: "dye", dye_slot: 0, target: { kind: "inventory", slot: 1 } },
    });
  });

  test("a garment already that colour asks for nothing; one that takes no dye is swapped as ever", () => {
    expect(nextInventoryMenuSelection(0, 3, dyeSlots)).toEqual({ picked: 0, move: null });
    expect(nextInventoryMenuSelection(0, 2, dyeSlots)).toEqual({
      picked: null,
      move: { from_slot: 0, to_slot: 2 },
    });
  });
});
