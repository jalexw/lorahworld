import { describe, expect, test } from "bun:test";
import { z } from "zod";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import mineBlock from "@/tests/mineBlock";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import createLorahworldGameStateSchema from "./game-state-schema";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import {
  createChestTransferRequestSchema,
  type ChestTransferRequest,
} from "@/SocketEvents/ChestTransferRequest";
import { DefaultCharacterAppearance } from "@/player";
import {
  createWorldBlock,
  getWorldBlockContents,
  type BlockCellPosition,
} from "@/Blocks/Block";
import { CHEST_CAPACITY } from "@/Blocks/chest-block-types";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { createInventoryItem } from "@/Inventory/createInventoryItem";

const UID = "11111111-1111-4111-8111-111111111111";
const config = MockServerConfig;
const CHEST: BlockCellPosition = [2, 0, 0];

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A player standing beside a chest holding arrows and a dyed shirt. */
function besideChest(): { builder: IGameStateBuilder; state: ILorahworldServerGameState } {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  state.player_positions[UID]!.position = [0.5, 0, 0.5];
  const shirt = { ...createInventoryItem("cloth_shirt", 0, 1), color: "#aa3344" };
  setWorldBlock(
    state.blocks,
    createWorldBlock("CHEST", CHEST, {
      facing: "west",
      contents: [createInventoryItem("arrow", 0, 12), null, shirt],
    }),
    config.chunk_size,
  );
  return { builder, state };
}

const transfer = (
  action: ChestTransferRequest["action"],
  slot?: number,
  position: BlockCellPosition = CHEST,
): ChestTransferRequest => ({
  type: "chestTransfer",
  uid: UID,
  position,
  action,
  ...(slot !== undefined ? { slot } : {}),
  timestamp: Date.now(),
});

/** A stack dragged onto a chosen slot (the chest dialog's drag and drop). */
const drag = (
  action: "take" | "store" | "move",
  slot: number,
  to_slot: number,
): ChestTransferRequest => ({ ...transfer(action, slot), to_slot });

const contentsOf = (state: ILorahworldServerGameState) =>
  getWorldBlockContents(getWorldBlock(state.blocks, CHEST)!)!;

describe("chests", () => {
  test("a chest carries its facing and a full slot list", () => {
    const chest = createWorldBlock("CHEST", [0, 0, 0]);
    expect(chest.facing).toBe("south");
    expect(chest.contents).toHaveLength(CHEST_CAPACITY);
    expect(chest.contents!.every((slot) => slot === null)).toBe(true);
    expect(() => createWorldBlock("DIRT", [0, 0, 0], { facing: "north" })).toThrow();
    expect(() => createWorldBlock("DIRT", [0, 0, 0], { contents: [] })).toThrow();
  });

  test("taking a stack moves it into the inventory, keeping its dye", () => {
    const { builder, state } = besideChest();
    builder.applyChestTransfer(transfer("take", 0));
    builder.applyChestTransfer(transfer("take", 2));
    expect(contentsOf(state).every((slot) => slot === null)).toBe(true);
    const slots = state.player_inventories[UID]!.slots;
    expect(slots.find((item) => item?.item_type_id === "arrow")?.quantity).toBe(12);
    expect(slots.find((item) => item?.item_type_id === "cloth_shirt")?.color).toBe("#aa3344");
    const edits = builder.drainBlockEdits();
    expect(edits.map((edit) => edit.kind)).toEqual(["blockUpdated", "blockUpdated"]);
    expect(builder.drainInventoryLog().some((entry) => entry.kind === "inventoryUpdated")).toBe(true);
    // The state stays schema-valid with a chest in it
    expect(createLorahworldGameStateSchema(z).safeParse(builder.exportState()).success).toBe(true);
  });

  test("storing a stack tops up the matching stack in the chest", () => {
    const { builder, state } = besideChest();
    giveInventoryItem(state, UID, "arrow", 5, 3);
    builder.applyChestTransfer(transfer("store", 3));
    expect(contentsOf(state)[0]?.quantity).toBe(17);
    expect(state.player_inventories[UID]!.slots[3]).toBeNull();
  });

  test("take all empties the chest into the pockets", () => {
    const { builder, state } = besideChest();
    builder.applyChestTransfer(transfer("take_all"));
    expect(contentsOf(state).every((slot) => slot === null)).toBe(true);
    expect(state.player_inventories[UID]!.slots.filter(Boolean)).toHaveLength(2);
  });

  test("a dragged stack lands on the slot it was dropped on, swapping with what lay there", () => {
    const { builder, state } = besideChest();
    giveInventoryItem(state, UID, "meat", 2, 4);
    builder.applyChestTransfer(drag("take", 0, 15));
    const slots = () => state.player_inventories[UID]!.slots;
    expect(slots()[15]).toMatchObject({ item_type_id: "arrow", quantity: 12 });
    builder.applyChestTransfer(drag("store", 15, 7));
    expect(contentsOf(state)[7]).toMatchObject({ item_type_id: "arrow", quantity: 12 });
    expect(slots()[15]).toBeNull();
    builder.applyChestTransfer(drag("take", 2, 4));
    expect(contentsOf(state)[2]).toMatchObject({ item_type_id: "meat", quantity: 2 });
    expect(slots()[4]).toMatchObject({ item_type_id: "cloth_shirt", color: "#aa3344" });
  });

  test("moving a stack inside the chest leaves the inventory alone", () => {
    const { builder, state } = besideChest();
    builder.drainInventoryLog();
    builder.applyChestTransfer(drag("move", 0, 9));
    builder.applyChestTransfer(drag("move", 2, CHEST_CAPACITY + 3));
    const contents = contentsOf(state);
    expect(contents).toHaveLength(CHEST_CAPACITY);
    expect(contents[0]).toBeNull();
    expect(contents[9]).toMatchObject({ item_type_id: "arrow", quantity: 12 });
    expect(contents[2]?.item_type_id).toBe("cloth_shirt");
    expect(builder.drainBlockEdits()).toHaveLength(1);
    expect(builder.drainInventoryLog()).toEqual([]);
  });

  test("a take all names no slots and a move names where it goes", () => {
    const schema = createChestTransferRequestSchema(z);
    expect(schema.safeParse(drag("take", 0, 39)).success).toBe(true);
    expect(schema.safeParse(transfer("move", 0)).success).toBe(false);
    expect(schema.safeParse({ ...transfer("take_all"), to_slot: 0 }).success).toBe(false);
    expect(schema.safeParse(drag("store", 0, 40)).success).toBe(false);
  });

  test("nothing moves out of reach, from an empty slot, or where there is no chest", () => {
    const { builder, state } = besideChest();
    builder.applyChestTransfer(transfer("take", 1));
    builder.applyChestTransfer(transfer("take", 0, [3, 0, 0]));
    state.player_positions[UID]!.position = [40.5, 0, 0.5];
    builder.applyChestTransfer(transfer("take", 0));
    expect(contentsOf(state)[0]?.quantity).toBe(12);
    expect(builder.drainBlockEdits()).toEqual([]);
  });

  test("breaking a chest spills everything it held, beside the chest itself", () => {
    const { builder, state } = besideChest();
    mineBlock(builder, UID, CHEST, 9);
    expect(getWorldBlock(state.blocks, CHEST)).toBeUndefined();
    const dropped = Object.values(state.dropped_items).map((drop) => drop.item);
    expect(dropped.map((item) => item.item_type_id).sort()).toEqual(["arrow", "chest", "cloth_shirt"]);
    expect(dropped.find((item) => item.item_type_id === "cloth_shirt")?.color).toBe("#aa3344");
  });

  test("a placed chest faces the way the placer asked", () => {
    const { builder, state } = besideChest();
    giveInventoryItem(state, UID, "chest", 2, 0);
    giveInventoryItem(state, UID, "stone_bricks", 2, 1);
    const place = (position: BlockCellPosition, block_type: "CHEST" | "STONE_BRICKS", slot: number) =>
      builder.applyPlaceBlock({
        type: "placeBlock",
        uid: UID,
        position,
        block_type,
        inventory_slot: slot,
        facing: "east",
        timestamp: Date.now(),
      });
    place([0, 0, 2], "CHEST", 0);
    place([1, 0, 2], "STONE_BRICKS", 1);
    expect(getWorldBlock(state.blocks, [0, 0, 2])?.facing).toBe("east");
    expect(getWorldBlock(state.blocks, [0, 0, 2])?.contents).toHaveLength(CHEST_CAPACITY);
    expect(getWorldBlock(state.blocks, [1, 0, 2])?.facing).toBeUndefined();
  });
});
