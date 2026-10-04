import { describe, expect, test } from "bun:test";
import {
  BLOCK_INTERACTION_REACH,
  CHEST_CAPACITY,
  createWorldBlock,
  type BlockCellPosition,
} from "@lorahworld/common/Blocks";
import { INVENTORY_CAPACITY, createInventoryItem } from "@lorahworld/common/Inventory";
import {
  chestDialogContents,
  chestTransferForClick,
  shouldChestDialogStayOpen,
  type IChestTransferContext,
} from "./chest-dialog-rules";

const UID = "11111111-1111-4111-8111-111111111111";
const CELL: BlockCellPosition = [4, 1, -2];

function context(): IChestTransferContext {
  const contents = new Array(CHEST_CAPACITY).fill(null);
  contents[3] = createInventoryItem("arrow", 0, 12);
  const inventory = new Array(INVENTORY_CAPACITY).fill(null);
  inventory[0] = createInventoryItem("tree_stick", 0, 1);
  return { uid: UID, cell: CELL, contents, inventory, timestamp: 5 };
}

describe("chestTransferForClick", () => {
  test("a click on a full chest slot takes it", () => {
    expect(chestTransferForClick({ kind: "chest_slot", slot: 3 }, context())).toEqual({
      type: "chestTransfer",
      uid: UID,
      position: [4, 1, -2],
      action: "take",
      slot: 3,
      timestamp: 5,
    });
  });

  test("a click on a full inventory slot stores it", () => {
    expect(chestTransferForClick({ kind: "inventory_slot", slot: 0 }, context())).toMatchObject({
      action: "store",
      slot: 0,
    });
  });

  test("take all names no slot", () => {
    const request = chestTransferForClick({ kind: "take_all" }, context());
    expect(request).toMatchObject({ action: "take_all" });
    expect(request && "slot" in request).toBeFalse();
  });

  test("empty slots and an empty chest send nothing", () => {
    const ctx = context();
    expect(chestTransferForClick({ kind: "chest_slot", slot: 0 }, ctx)).toBeNull();
    expect(chestTransferForClick({ kind: "inventory_slot", slot: 5 }, ctx)).toBeNull();
    const empty = { ...ctx, contents: new Array(CHEST_CAPACITY).fill(null) };
    expect(chestTransferForClick({ kind: "take_all" }, empty)).toBeNull();
  });

  test("the request carries a copy of the cell", () => {
    const ctx = context();
    const request = chestTransferForClick({ kind: "chest_slot", slot: 3 }, ctx);
    expect(request?.position).not.toBe(ctx.cell);
  });
});

describe("chestDialogContents", () => {
  test("a chest's slots, null for anything else or nothing", () => {
    expect(chestDialogContents(createWorldBlock("CHEST", CELL))).toHaveLength(CHEST_CAPACITY);
    expect(chestDialogContents(createWorldBlock("DIRT", CELL))).toBeNull();
    expect(chestDialogContents(undefined)).toBeNull();
  });
});

describe("shouldChestDialogStayOpen", () => {
  const chest = createWorldBlock("CHEST", CELL);
  const beside: [number, number, number] = [3.5, 1, -1.5];

  test("stays open beside the chest", () => {
    expect(shouldChestDialogStayOpen({ cell: CELL, block: chest, position: beside, dead: false })).toBeTrue();
  });

  test("closes once the chest is gone or replaced", () => {
    expect(shouldChestDialogStayOpen({ cell: CELL, block: undefined, position: beside, dead: false })).toBeFalse();
    expect(
      shouldChestDialogStayOpen({ cell: CELL, block: createWorldBlock("DIRT", CELL), position: beside, dead: false }),
    ).toBeFalse();
  });

  test("closes out of reach, on death, or without a position", () => {
    const far: [number, number, number] = [4.5 + BLOCK_INTERACTION_REACH + 1, 1, -1.5];
    expect(shouldChestDialogStayOpen({ cell: CELL, block: chest, position: far, dead: false })).toBeFalse();
    expect(shouldChestDialogStayOpen({ cell: CELL, block: chest, position: beside, dead: true })).toBeFalse();
    expect(shouldChestDialogStayOpen({ cell: CELL, block: chest, position: null, dead: false })).toBeFalse();
  });
});
