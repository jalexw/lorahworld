import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/utils/config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceDroppedItemRemovedEvent,
  AnnounceDroppedItemUpdatedEvent,
  AnnounceInventoryUpdatedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createWorldBlock, setWorldBlock } from "@lorahworld/common/Blocks";
import {
  BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS,
  createInventoryItem,
  INVENTORY_CAPACITY,
} from "@lorahworld/common/Inventory";
import { secondsToTicks } from "@lorahworld/common/Combat";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "item-tester",
      appearance: DefaultCharacterAppearance,
    },
  };
}

function stateWithSpawnedPlayerAt(
  uid: string,
  position: [number, number, number],
): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = position;
  return state;
}

interface ICapturedEvents {
  inventories: { event: AnnounceInventoryUpdatedEvent; to_uid: string }[];
  drops: { event: AnnounceDroppedItemUpdatedEvent; to_uid?: string }[];
  removals: AnnounceDroppedItemRemovedEvent[];
}

function capture(): { events: ICapturedEvents; broadcaster: ReturnType<typeof createNoOpGameTickStateBroadcaster> } {
  const events: ICapturedEvents = { inventories: [], drops: [], removals: [] };
  const broadcaster = createNoOpGameTickStateBroadcaster({
    inventoryUpdated: (event, to_uid) => events.inventories.push({ event, to_uid }),
    droppedItemUpdated: (event, to_uid) => events.drops.push({ event, to_uid }),
    droppedItemRemoved: (event) => events.removals.push(event),
  });
  return { events, broadcaster };
}

describe("Game tick inventory pipeline", () => {
  test("a joining player is sent their (empty) inventory and every drop already on the ground", () => {
    const uid = crypto.randomUUID();
    const state = createDefaultGameState(DEFAULT_WORLD_ID);
    const existingDropId = crypto.randomUUID();
    state.dropped_items[existingDropId] = {
      dropped_item_id: existingDropId,
      item: createInventoryItem("stone_block", 0, 3),
      position: [4, 0, 4],
      velocity: [0, 0, 0],
      resting: true,
      dropped_at_tick: 0,
      pickup_ready_tick: 0,
      expires_at_tick: 100_000,
    };
    const { events, broadcaster } = capture();
    const result = gameTick({
      state,
      inputs: [joinRequestFor(uid)],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster,
      logger,
    });
    expect(isValidGameState(result.state)).toBeTrue();
    expect(events.inventories).toHaveLength(1);
    expect(events.inventories[0]!.to_uid).toBe(uid);
    expect(events.inventories[0]!.event.uid).toBe(uid);
    expect(events.inventories[0]!.event.slots).toHaveLength(INVENTORY_CAPACITY);
    expect(events.inventories[0]!.event.slots.every((slot) => slot === null)).toBeTrue();
    // The catch-up snapshot goes to the joiner alone
    expect(events.drops).toHaveLength(1);
    expect(events.drops[0]!.to_uid).toBe(uid);
    expect(events.drops[0]!.event.dropped_item.dropped_item_id).toBe(existingDropId);
  });

  test("breaking a block drops its item, which the breaker then picks up", () => {
    const uid = crypto.randomUUID();
    let state = stateWithSpawnedPlayerAt(uid, [2.5, 0, 0.5]);
    setWorldBlock(
      state.blocks,
      createWorldBlock("DIRT", [2, 0, 0]),
      server_config.chunk_size,
    );
    const { events, broadcaster } = capture();
    state = gameTick({
      state,
      inputs: [
        { type: "breakBlock", uid, position: [2, 0, 0], timestamp: Date.now() },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster,
      logger,
    }).state;
    expect(isValidGameState(state)).toBeTrue();
    const dropIds = Object.keys(state.dropped_items);
    expect(dropIds).toHaveLength(1);
    // The spawn is broadcast to the whole world
    expect(events.drops.length).toBeGreaterThanOrEqual(1);
    expect(events.drops[0]!.to_uid).toBeUndefined();
    expect(events.drops[0]!.event.dropped_item.item.item_type_id).toBe("dirt_block");
    expect(events.drops[0]!.event.world).toBe(DEFAULT_WORLD_ID);

    // Stand still through the pickup delay: the drop lands and is pocketed
    const ticksToWait =
      secondsToTicks(BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS, server_config.tickrate) +
      secondsToTicks(1, server_config.tickrate);
    for (let i = 0; i < ticksToWait; i++) {
      state = gameTick({
        state,
        inputs: [],
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        logger,
      }).state;
      // Keep the player planted where the block was
      state.player_positions[uid]!.position = [2.5, 0, 0.5];
      state.player_positions[uid]!.velocity = [0, 0, 0];
    }
    expect(Object.keys(state.dropped_items)).toHaveLength(0);
    expect(state.player_inventories[uid]!.slots[0]?.item_type_id).toBe("dirt_block");
    expect(events.removals).toHaveLength(1);
    expect(events.removals[0]!.reason).toBe("picked_up");
    expect(events.removals[0]!.picked_up_by_uid).toBe(uid);
    const inventorySnapshot = events.inventories.at(-1)!;
    expect(inventorySnapshot.to_uid).toBe(uid);
    expect(inventorySnapshot.event.slots[0]?.item_type_id).toBe("dirt_block");
    expect(inventorySnapshot.event.slots[0]?.quantity).toBe(1);
  });

  test("moving and dropping inventory items through the tick", () => {
    const uid = crypto.randomUUID();
    let state = stateWithSpawnedPlayerAt(uid, [0.5, 0, 0.5]);
    state.player_inventories[uid]!.slots[0] = createInventoryItem("sand_block", 0, 4);
    const { events, broadcaster } = capture();
    state = gameTick({
      state,
      inputs: [
        {
          type: "moveInventoryItem",
          uid,
          from_slot: 0,
          to_slot: 12,
          timestamp: Date.now(),
        },
        {
          type: "dropInventoryItem",
          uid,
          slot: 12,
          quantity: 1,
          yaw: Math.PI / 2,
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster,
      logger,
    }).state;
    expect(isValidGameState(state)).toBeTrue();
    expect(state.player_inventories[uid]!.slots[0]).toBeNull();
    expect(state.player_inventories[uid]!.slots[12]?.quantity).toBe(3);
    // Two changes to one inventory in a tick collapse into one snapshot
    expect(events.inventories).toHaveLength(1);
    expect(events.inventories[0]!.event.slots[12]?.quantity).toBe(3);
    const drops = Object.values(state.dropped_items);
    expect(drops).toHaveLength(1);
    expect(drops[0]!.item.item_type_id).toBe("sand_block");
    expect(drops[0]!.dropped_by_uid).toBe(uid);
    // Thrown toward +X (yaw π/2)
    expect(drops[0]!.velocity[0]).toBeGreaterThan(0);
    expect(events.drops).toHaveLength(1);
  });
});
