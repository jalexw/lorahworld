import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { CHEST_CAPACITY, type BlockCellPosition } from "@lorahworld/common/Blocks";
import { INVENTORY_CAPACITY, createInventoryItem } from "@lorahworld/common/Inventory";
import { createChestTransferRequestSchema } from "@lorahworld/common/SocketEvents";
import { chestTransferForDrop, resolveChestDialogDrop } from "./chest-dialog-drop";

const UID = "11111111-1111-4111-8111-111111111111";
const CELL: BlockCellPosition = [4, 1, -2];

function slots() {
  const contents = new Array(CHEST_CAPACITY).fill(null);
  contents[3] = createInventoryItem("arrow", 0, 12);
  const inventory = new Array(INVENTORY_CAPACITY).fill(null);
  inventory[0] = createInventoryItem("tree_stick", 0, 1);
  return { contents, inventory };
}

const chest = (slot: number) => ({ kind: "chest", slot }) as const;
const pocket = (slot: number) => ({ kind: "inventory", slot }) as const;

describe("resolveChestDialogDrop", () => {
  const { contents, inventory } = slots();

  test("a chest stack dropped on one of your slots is taken into it", () => {
    expect(resolveChestDialogDrop(chest(3), pocket(12), contents, inventory)).toEqual({
      kind: "chest_transfer",
      action: "take",
      slot: 3,
      to_slot: 12,
    });
  });

  test("one of yours dropped on a chest slot is stored there, even onto a stack", () => {
    expect(resolveChestDialogDrop(pocket(0), chest(3), contents, inventory)).toEqual({
      kind: "chest_transfer",
      action: "store",
      slot: 0,
      to_slot: 3,
    });
  });

  test("within the chest it moves, within your pockets it is an inventory move", () => {
    expect(resolveChestDialogDrop(chest(3), chest(19), contents, inventory)).toMatchObject({
      action: "move",
      slot: 3,
      to_slot: 19,
    });
    expect(resolveChestDialogDrop(pocket(0), pocket(9), contents, inventory)).toEqual({
      kind: "inventory_move",
      from_slot: 0,
      to_slot: 9,
    });
  });

  test("an empty source, its own slot, nowhere, a slot past the chest or gear is nothing", () => {
    expect(resolveChestDialogDrop(chest(4), pocket(1), contents, inventory)).toBeNull();
    expect(resolveChestDialogDrop(pocket(1), chest(4), contents, inventory)).toBeNull();
    expect(resolveChestDialogDrop(chest(3), chest(3), contents, inventory)).toBeNull();
    expect(resolveChestDialogDrop(chest(3), null, contents, inventory)).toBeNull();
    expect(resolveChestDialogDrop(pocket(0), chest(CHEST_CAPACITY), contents, inventory)).toBeNull();
    expect(
      resolveChestDialogDrop(pocket(0), { kind: "equipment", slot: "torso" }, contents, inventory),
    ).toBeNull();
  });
});

describe("chestTransferForDrop", () => {
  test("names the chest, the slot it came from and where it lands, and passes the schema", () => {
    const request = chestTransferForDrop(
      { kind: "chest_transfer", action: "move", slot: 3, to_slot: 19 },
      { uid: UID, cell: CELL, timestamp: 5 },
    );
    expect(request).toEqual({
      type: "chestTransfer",
      uid: UID,
      position: [4, 1, -2],
      action: "move",
      slot: 3,
      to_slot: 19,
      timestamp: 5,
    });
    expect(createChestTransferRequestSchema(z).safeParse(request).success).toBe(true);
  });
});
