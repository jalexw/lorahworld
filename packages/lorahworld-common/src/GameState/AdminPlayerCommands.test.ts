import { describe, expect, it } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import {
  countItemsOfType,
  createEmptyInventorySlots,
} from "@/Inventory/inventory-slots";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import {
  BULK_ITEM_MAX_STACK_SIZE,
  TOOL_ITEM_MAX_STACK_SIZE,
} from "@/Inventory/item-type-registry";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";
import { isValidGameState } from "./is-valid-game-state";
import type { TAdminPlayerCommandResult } from "./admin-player-commands";
import { isAdminPlayerCommand } from "./admin-player-commands";

const UID = "11111111-1111-4111-8111-111111111111";
const STRANGER_UID = "22222222-2222-4222-8222-222222222222";
const REQUEST_ID = "req-1";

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

function spawned(uid: string = UID): LorahworldServerGameStateBuilder {
  const builder = makeBuilder();
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  // The join logs the player's starting (empty) inventory; the tests below
  // only care about what the commands log
  builder.drainInventoryLog();
  return builder;
}

function only(
  results: readonly TAdminPlayerCommandResult[],
): TAdminPlayerCommandResult {
  expect(results).toHaveLength(1);
  return results[0]!;
}

describe("isAdminPlayerCommand", () => {
  it("recognizes the two admin per-player command inputs", () => {
    expect(
      isAdminPlayerCommand({ type: "healPlayer", request_id: "r", uid: UID }),
    ).toBeTrue();
    expect(
      isAdminPlayerCommand({
        type: "giveItem",
        request_id: "r",
        uid: UID,
        item_type_id: "dirt_block",
        quantity: 1,
      }),
    ).toBeTrue();
    expect(isAdminPlayerCommand({ type: "meleeAttack", uid: UID })).toBeFalse();
    expect(isAdminPlayerCommand(null)).toBeFalse();
  });
});

describe("applyHealPlayer", () => {
  it("restores a wounded living player to full health and answers with it", () => {
    const builder = spawned();
    const state = builder.exportState();
    state.player_states[UID]!.health = 12;

    builder.applyHealPlayer({ type: "healPlayer", request_id: REQUEST_ID, uid: UID });

    expect(state.player_states[UID]!.health).toBe(MockServerConfig.max_health);
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: true,
      type: "healPlayer",
      uid: UID,
      health: MockServerConfig.max_health,
      max_health: MockServerConfig.max_health,
    });
    // Drained: a second drain is empty
    expect(builder.drainAdminPlayerCommandResults()).toHaveLength(0);
    expect(isValidGameState(state)).toBeTrue();
  });

  it("is a no-op success on a player already at full health", () => {
    const builder = spawned();
    builder.applyHealPlayer({ type: "healPlayer", request_id: REQUEST_ID, uid: UID });
    const result = only(builder.drainAdminPlayerCommandResults());
    expect(result.ok).toBeTrue();
    expect(builder.exportState().player_states[UID]!.health).toBe(
      MockServerConfig.max_health,
    );
  });

  it("refuses to heal a dead player (the respawn flow owns them)", () => {
    const builder = spawned();
    const state = builder.exportState();
    state.player_states[UID]!.health = 0;
    state.player_last_death[UID] = state.server_tick;

    builder.applyHealPlayer({ type: "healPlayer", request_id: REQUEST_ID, uid: UID });

    expect(state.player_states[UID]!.health).toBe(0);
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: false,
      code: "dead",
    });
  });

  it("refuses a player who joined but has not spawned yet", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(UID));
    builder.applyHealPlayer({ type: "healPlayer", request_id: REQUEST_ID, uid: UID });
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: false,
      code: "not_spawned",
    });
  });

  it("refuses a player who is not in the world", () => {
    const builder = spawned();
    builder.applyHealPlayer({
      type: "healPlayer",
      request_id: REQUEST_ID,
      uid: STRANGER_UID,
    });
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: false,
      code: "not_in_world",
    });
  });

  it("rejects a malformed command outright", () => {
    const builder = spawned();
    expect(() =>
      builder.applyHealPlayer({
        type: "giveItem",
        request_id: REQUEST_ID,
        uid: UID,
      } as never),
    ).toThrow(TypeError);
    expect(() =>
      builder.applyHealPlayer({
        type: "healPlayer",
        request_id: REQUEST_ID,
        uid: "not-a-uuid",
      }),
    ).toThrow(TypeError);
  });
});

describe("applyGiveItem", () => {
  it("stacks the items into the inventory and logs the change", () => {
    const builder = spawned();
    const state = builder.exportState();

    builder.applyGiveItem({
      type: "giveItem",
      request_id: REQUEST_ID,
      uid: UID,
      item_type_id: "dirt_block",
      quantity: 70,
    });

    const slots = state.player_inventories[UID]!.slots;
    expect(countItemsOfType(slots, "dirt_block")).toBe(70);
    // 64 + 6, Minecraft-style, hotbar first
    expect(slots[0]?.quantity).toBe(BULK_ITEM_MAX_STACK_SIZE);
    expect(slots[1]?.quantity).toBe(6);
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: true,
      type: "giveItem",
      uid: UID,
      item_type_id: "dirt_block",
      given: 70,
      remaining: 0,
    });
    expect(builder.drainInventoryLog()).toEqual([
      { kind: "inventoryUpdated", uid: UID },
    ]);
    expect(isValidGameState(state)).toBeTrue();
  });

  it("tops up an existing stack before opening a new one", () => {
    const builder = spawned();
    const state = builder.exportState();
    const slots = createEmptyInventorySlots();
    slots[3] = createInventoryItem("stone_block", 0, 60);
    state.player_inventories[UID]!.slots = slots;

    builder.applyGiveItem({
      type: "giveItem",
      request_id: REQUEST_ID,
      uid: UID,
      item_type_id: "stone_block",
      quantity: 5,
    });

    expect(state.player_inventories[UID]!.slots[3]?.quantity).toBe(
      BULK_ITEM_MAX_STACK_SIZE,
    );
    expect(state.player_inventories[UID]!.slots[0]?.quantity).toBe(1);
  });

  it("gives tools one per slot", () => {
    const builder = spawned();
    builder.applyGiveItem({
      type: "giveItem",
      request_id: REQUEST_ID,
      uid: UID,
      item_type_id: "fire_staff",
      quantity: 2,
    });
    const slots = builder.exportState().player_inventories[UID]!.slots;
    expect(slots[0]?.item_type_id).toBe("fire_staff");
    expect(slots[0]?.quantity).toBe(TOOL_ITEM_MAX_STACK_SIZE);
    expect(slots[1]?.item_type_id).toBe("fire_staff");
  });

  it("reports what did not fit when the inventory fills up part-way", () => {
    const builder = spawned();
    const state = builder.exportState();
    const slots = createEmptyInventorySlots();
    for (let index = 0; index < INVENTORY_CAPACITY - 1; index++) {
      slots[index] = createInventoryItem("fire_staff");
    }
    state.player_inventories[UID]!.slots = slots;

    builder.applyGiveItem({
      type: "giveItem",
      request_id: REQUEST_ID,
      uid: UID,
      item_type_id: "sand_block",
      quantity: 100,
    });

    expect(countItemsOfType(state.player_inventories[UID]!.slots, "sand_block")).toBe(
      BULK_ITEM_MAX_STACK_SIZE,
    );
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: true,
      type: "giveItem",
      uid: UID,
      item_type_id: "sand_block",
      given: BULK_ITEM_MAX_STACK_SIZE,
      remaining: 100 - BULK_ITEM_MAX_STACK_SIZE,
    });
  });

  it("refuses when nothing fits at all, leaving the inventory untouched", () => {
    const builder = spawned();
    const state = builder.exportState();
    const slots = createEmptyInventorySlots();
    for (let index = 0; index < INVENTORY_CAPACITY; index++) {
      slots[index] = createInventoryItem("fire_staff");
    }
    state.player_inventories[UID]!.slots = slots;

    builder.applyGiveItem({
      type: "giveItem",
      request_id: REQUEST_ID,
      uid: UID,
      item_type_id: "sand_block",
      quantity: 1,
    });

    expect(state.player_inventories[UID]!.slots).toBe(slots);
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: false,
      code: "inventory_full",
    });
    expect(builder.drainInventoryLog()).toHaveLength(0);
  });

  it("still gives to a dead player — the inventory outlives a death", () => {
    const builder = spawned();
    const state = builder.exportState();
    state.player_states[UID]!.health = 0;
    builder.applyGiveItem({
      type: "giveItem",
      request_id: REQUEST_ID,
      uid: UID,
      item_type_id: "tree_stick",
      quantity: 1,
    });
    expect(only(builder.drainAdminPlayerCommandResults()).ok).toBeTrue();
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "tree_stick")).toBe(1);
  });

  it("refuses a player who is not in the world", () => {
    const builder = spawned();
    builder.applyGiveItem({
      type: "giveItem",
      request_id: REQUEST_ID,
      uid: STRANGER_UID,
      item_type_id: "tree_stick",
      quantity: 1,
    });
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: false,
      code: "not_in_world",
    });
  });

  it("rejects a non-positive quantity outright", () => {
    const builder = spawned();
    expect(() =>
      builder.applyGiveItem({
        type: "giveItem",
        request_id: REQUEST_ID,
        uid: UID,
        item_type_id: "tree_stick",
        quantity: 0,
      }),
    ).toThrow(TypeError);
  });
});
