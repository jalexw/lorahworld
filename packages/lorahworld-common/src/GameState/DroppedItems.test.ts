import { describe, it, expect } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { createWorldBlock } from "@/Blocks/Block";
import {
  BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS,
  DROPPED_ITEM_LIFETIME_SECONDS,
  THROWN_ITEM_PICKUP_DELAY_SECONDS,
} from "@/Inventory/DroppedItem";
import { countItemsOfType, createEmptyInventorySlots } from "@/Inventory/inventory-slots";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { BULK_ITEM_MAX_STACK_SIZE } from "@/Inventory/item-type-registry";
import { secondsToTicks } from "@/Combat/combat-constants";
import { isValidGameState } from "./is-valid-game-state";

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER_UID = "22222222-2222-4222-8222-222222222222";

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

function makeBuilder(): LorahworldServerGameStateBuilder {
  return LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config: MockServerConfig,
    logger,
  });
}

function spawnAt(
  builder: LorahworldServerGameStateBuilder,
  uid: string,
  position: [number, number, number],
): void {
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = position;
}

/** Run the dropped-item simulation for `ticks` ticks, advancing the clock. */
function advance(
  builder: LorahworldServerGameStateBuilder,
  ticks: number,
): TInventoryLogEntry[] {
  const log: TInventoryLogEntry[] = [];
  const state: ILorahworldServerGameState = builder.exportState();
  for (let i = 0; i < ticks; i++) {
    builder.updateDroppedItems();
    log.push(...builder.drainInventoryLog());
    state.server_tick += 1;
  }
  return log;
}

function ticks(seconds: number): number {
  return secondsToTicks(seconds, MockServerConfig.tickrate);
}

describe("joining and leaving", () => {
  it("players join with an empty inventory and it is announced to them", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(UID));
    const state = builder.exportState();
    expect(state.player_inventories[UID]?.slots).toEqual(
      createEmptyInventorySlots(),
    );
    expect(builder.drainInventoryLog()).toEqual([
      { kind: "inventoryUpdated", uid: UID },
    ]);
    builder.leaveGame(UID);
    expect(builder.exportState().player_inventories[UID]).toBeUndefined();
    expect(isValidGameState(builder.exportState())).toBe(true);
  });
});

describe("breaking blocks drops items", () => {
  it("a broken block pops its drop out of the cell and logs it", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    setWorldBlock(
      state.blocks,
      createWorldBlock("STONE", [2, 0, 0]),
      MockServerConfig.chunk_size,
    );
    builder.drainInventoryLog();
    builder.applyBreakBlock({
      type: "breakBlock",
      uid: UID,
      position: [2, 0, 0],
      timestamp: Date.now(),
    });
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeUndefined();
    const drops = Object.values(state.dropped_items);
    expect(drops).toHaveLength(1);
    const drop = drops[0]!;
    expect(drop.item.item_type_id).toBe("stone_block");
    expect(drop.item.quantity).toBe(1);
    expect(drop.position[0]).toBeCloseTo(2.5);
    expect(drop.position[2]).toBeCloseTo(0.5);
    expect(drop.velocity[1]).toBeGreaterThan(0);
    expect(drop.resting).toBe(false);
    expect(drop.pickup_ready_tick).toBe(
      state.server_tick + ticks(BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS),
    );
    expect(drop.expires_at_tick).toBe(
      state.server_tick + ticks(DROPPED_ITEM_LIFETIME_SECONDS),
    );
    expect(builder.drainInventoryLog()).toEqual([
      { kind: "droppedItemUpdated", dropped_item_id: drop.dropped_item_id },
    ]);
    expect(isValidGameState(state)).toBe(true);
  });

  it("the drop falls, lands on the ground and comes to rest", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    setWorldBlock(
      state.blocks,
      createWorldBlock("DIRT", [2, 1, 0]),
      MockServerConfig.chunk_size,
    );
    builder.applyBreakBlock({
      type: "breakBlock",
      uid: UID,
      position: [2, 1, 0],
      timestamp: Date.now(),
    });
    // Reach was checked against the player at break time; now stand far
    // away so nothing gets picked up while it falls
    state.player_positions[UID]!.position = [50, 0, 50];
    const drop = Object.values(state.dropped_items)[0]!;
    // Fell out of the air within a couple of seconds and stopped moving
    const log = advance(builder, ticks(3));
    expect(drop.resting).toBe(true);
    expect(drop.position[1]).toBeCloseTo(0, 5);
    expect(drop.velocity).toEqual([0, 0, 0]);
    // Only the ticks it moved on were logged; a resting drop is silent
    const updates = log.filter((e) => e.kind === "droppedItemUpdated");
    expect(updates.length).toBeGreaterThan(0);
    expect(updates.length).toBeLessThan(ticks(3));
    expect(advance(builder, 5)).toHaveLength(0);
  });

  it("a nearby player collects the drop once its pickup delay passes", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [2.5, 0, 0.5]);
    const state = builder.exportState();
    setWorldBlock(
      state.blocks,
      createWorldBlock("SAND", [2, 0, 0]),
      MockServerConfig.chunk_size,
    );
    builder.applyBreakBlock({
      type: "breakBlock",
      uid: UID,
      position: [2, 0, 0],
      timestamp: Date.now(),
    });
    builder.drainInventoryLog();
    const dropId = Object.keys(state.dropped_items)[0]!;
    // Not yet: the pickup delay keeps it on the ground for a moment
    advance(builder, 1);
    expect(state.dropped_items[dropId]).toBeDefined();
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "sand_block")).toBe(0);
    const log = advance(builder, ticks(BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS) + 1);
    expect(state.dropped_items[dropId]).toBeUndefined();
    expect(state.player_inventories[UID]!.slots[0]?.item_type_id).toBe("sand_block");
    expect(state.player_inventories[UID]!.slots[0]?.quantity).toBe(1);
    expect(log).toContainEqual({ kind: "inventoryUpdated", uid: UID });
    expect(log).toContainEqual(
      expect.objectContaining({
        kind: "droppedItemRemoved",
        dropped_item_id: dropId,
        reason: "picked_up",
        picked_up_by_uid: UID,
      }),
    );
  });

  it("a full inventory leaves the drop on the ground", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [2.5, 0, 0.5]);
    const state = builder.exportState();
    state.player_inventories[UID]!.slots = createEmptyInventorySlots().map(() =>
      createInventoryItem("stone_block", 0, BULK_ITEM_MAX_STACK_SIZE),
    );
    setWorldBlock(
      state.blocks,
      createWorldBlock("DIRT", [2, 0, 0]),
      MockServerConfig.chunk_size,
    );
    builder.applyBreakBlock({
      type: "breakBlock",
      uid: UID,
      position: [2, 0, 0],
      timestamp: Date.now(),
    });
    advance(builder, ticks(BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS) + 5);
    expect(Object.keys(state.dropped_items)).toHaveLength(1);
  });

  it("drops expire after their lifetime", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    setWorldBlock(
      state.blocks,
      createWorldBlock("DIRT", [5, 0, 0]),
      MockServerConfig.chunk_size,
    );
    builder.applyBreakBlock({
      type: "breakBlock",
      uid: UID,
      position: [5, 0, 0],
      timestamp: Date.now(),
    });
    state.player_positions[UID]!.position = [50, 0, 50];
    const dropId = Object.keys(state.dropped_items)[0]!;
    state.server_tick = state.dropped_items[dropId]!.expires_at_tick;
    const log = advance(builder, 1);
    expect(state.dropped_items[dropId]).toBeUndefined();
    expect(log).toContainEqual(
      expect.objectContaining({
        kind: "droppedItemRemoved",
        dropped_item_id: dropId,
        reason: "expired",
      }),
    );
  });
});

describe("placing blocks consumes inventory", () => {
  it("takes one block out of the named hotbar slot", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    giveInventoryItem(state, UID, "dirt_block", 3, 4);
    builder.drainInventoryLog();
    builder.applyPlaceBlock({
      type: "placeBlock",
      uid: UID,
      position: [2, 0, 0],
      block_type: "DIRT",
      inventory_slot: 4,
      timestamp: Date.now(),
    });
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.block_type).toBe("DIRT");
    expect(state.player_inventories[UID]!.slots[4]?.quantity).toBe(2);
    expect(builder.drainInventoryLog()).toEqual([
      { kind: "inventoryUpdated", uid: UID },
    ]);
  });

  it("empties the slot when the last block is placed", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    giveInventoryItem(state, UID, "dirt_block", 1, 0);
    builder.applyPlaceBlock({
      type: "placeBlock",
      uid: UID,
      position: [2, 0, 0],
      block_type: "DIRT",
      inventory_slot: 0,
      timestamp: Date.now(),
    });
    expect(state.player_inventories[UID]!.slots[0]).toBeNull();
  });

  it("refuses placements the slot cannot pay for", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    // Empty slot
    builder.applyPlaceBlock({
      type: "placeBlock",
      uid: UID,
      position: [2, 0, 0],
      block_type: "DIRT",
      inventory_slot: 0,
      timestamp: Date.now(),
    });
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeUndefined();
    // Slot holds a different block
    giveInventoryItem(state, UID, "sand_block", 5, 0);
    builder.applyPlaceBlock({
      type: "placeBlock",
      uid: UID,
      position: [2, 0, 0],
      block_type: "DIRT",
      inventory_slot: 0,
      timestamp: Date.now(),
    });
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeUndefined();
    // Slot holds a weapon
    giveInventoryItem(state, UID, "tree_stick", 1, 1);
    builder.applyPlaceBlock({
      type: "placeBlock",
      uid: UID,
      position: [2, 0, 0],
      block_type: "DIRT",
      inventory_slot: 1,
      timestamp: Date.now(),
    });
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeUndefined();
    expect(state.player_inventories[UID]!.slots[0]?.quantity).toBe(5);
    expect(builder.drainBlockEdits()).toHaveLength(0);
  });
});

describe("inventory actions", () => {
  it("moveInventoryItem reorders the player's own slots", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    giveInventoryItem(state, UID, "tree_stick", 1, 0);
    builder.drainInventoryLog();
    builder.applyMoveInventoryItem({
      type: "moveInventoryItem",
      uid: UID,
      from_slot: 0,
      to_slot: 25,
      timestamp: Date.now(),
    });
    expect(state.player_inventories[UID]!.slots[0]).toBeNull();
    expect(state.player_inventories[UID]!.slots[25]?.item_type_id).toBe("tree_stick");
    expect(builder.drainInventoryLog()).toEqual([
      { kind: "inventoryUpdated", uid: UID },
    ]);
    // A no-op move logs nothing
    builder.applyMoveInventoryItem({
      type: "moveInventoryItem",
      uid: UID,
      from_slot: 0,
      to_slot: 1,
      timestamp: Date.now(),
    });
    expect(builder.drainInventoryLog()).toHaveLength(0);
  });

  it("dropInventoryItem throws items forward and they can be re-collected later", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    giveInventoryItem(state, UID, "dirt_block", 5, 2);
    builder.drainInventoryLog();
    builder.applyDropInventoryItem({
      type: "dropInventoryItem",
      uid: UID,
      slot: 2,
      quantity: 2,
      yaw: 0, // facing +Z
      timestamp: Date.now(),
    });
    expect(state.player_inventories[UID]!.slots[2]?.quantity).toBe(3);
    const drops = Object.values(state.dropped_items);
    expect(drops).toHaveLength(1);
    const drop = drops[0]!;
    expect(drop.item.item_type_id).toBe("dirt_block");
    expect(drop.item.quantity).toBe(2);
    expect(drop.dropped_by_uid).toBe(UID);
    expect(drop.velocity[2]).toBeGreaterThan(0);
    expect(drop.pickup_ready_tick).toBe(
      state.server_tick + ticks(THROWN_ITEM_PICKUP_DELAY_SECONDS),
    );
    const log = builder.drainInventoryLog();
    expect(log).toContainEqual({ kind: "inventoryUpdated", uid: UID });
    expect(log).toContainEqual({
      kind: "droppedItemUpdated",
      dropped_item_id: drop.dropped_item_id,
    });

    // Walk over to it after the delay and it comes back
    advance(builder, ticks(THROWN_ITEM_PICKUP_DELAY_SECONDS) + ticks(1));
    state.player_positions[UID]!.position = [
      drop.position[0],
      drop.position[1],
      drop.position[2],
    ];
    advance(builder, 1);
    expect(state.dropped_items[drop.dropped_item_id]).toBeUndefined();
    expect(state.player_inventories[UID]!.slots[2]?.quantity).toBe(5);
  });

  it("another player can collect what was thrown", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    spawnAt(builder, OTHER_UID, [40, 0, 40]);
    const state = builder.exportState();
    giveInventoryItem(state, UID, "fire_staff", 1, 0);
    builder.applyDropInventoryItem({
      type: "dropInventoryItem",
      uid: UID,
      slot: 0,
      yaw: 0,
      timestamp: Date.now(),
    });
    const drop = Object.values(state.dropped_items)[0]!;
    state.player_positions[UID]!.position = [40, 0, 40];
    advance(builder, ticks(THROWN_ITEM_PICKUP_DELAY_SECONDS) + ticks(1));
    state.player_positions[OTHER_UID]!.position = [
      drop.position[0],
      drop.position[1],
      drop.position[2],
    ];
    advance(builder, 1);
    expect(state.player_inventories[OTHER_UID]!.slots[0]?.item_type_id).toBe("fire_staff");
    expect(state.player_inventories[UID]!.slots[0]).toBeNull();
  });

  it("ignores drops from dead players and empty slots", () => {
    const builder = makeBuilder();
    spawnAt(builder, UID, [0.5, 0, 0.5]);
    const state = builder.exportState();
    builder.applyDropInventoryItem({
      type: "dropInventoryItem",
      uid: UID,
      slot: 0,
      yaw: 0,
      timestamp: Date.now(),
    });
    expect(Object.keys(state.dropped_items)).toHaveLength(0);
    giveInventoryItem(state, UID, "dirt_block", 1, 0);
    state.player_states[UID]!.health = 0;
    builder.applyDropInventoryItem({
      type: "dropInventoryItem",
      uid: UID,
      slot: 0,
      yaw: 0,
      timestamp: Date.now(),
    });
    expect(Object.keys(state.dropped_items)).toHaveLength(0);
  });
});
