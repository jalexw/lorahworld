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
  AnnounceBlockBrokenEvent,
  AnnounceBlockPlacedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import {
  getWorldBlock,
  type TBlockEditLogEntry,
} from "@lorahworld/common/Blocks";
import { createInventoryItem } from "@lorahworld/common/Inventory";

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
      name: "block-tester",
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A state with one spawned player standing at the given position. */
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
  // Placements come out of the hotbar: slot 0 holds stone, slot 1 dirt
  state.player_inventories[uid]!.slots[0] = createInventoryItem("stone_block", 0, 64);
  state.player_inventories[uid]!.slots[1] = createInventoryItem("dirt_block", 0, 64);
  return state;
}

describe("Game tick block edit pipeline", () => {
  test("a placeBlock input stores the block, broadcasts blockPlaced, and reports the edit for persistence", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0.5, 0, 0.5]);

    const placedEvents: AnnounceBlockPlacedEvent[] = [];
    const persistedEdits: TBlockEditLogEntry[] = [];
    const result = gameTick({
      state,
      inputs: [
        {
          type: "placeBlock",
          uid,
          position: [2, 0, 0],
          block_type: "STONE",
          inventory_slot: 0,
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        blockPlaced: (e) => placedEvents.push(e),
      }),
      hooks: {
        onBlockEditsApplied: (edits) => persistedEdits.push(...edits),
      },
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(getWorldBlock(result.state.blocks, [2, 0, 0])?.block_type).toBe(
      "STONE",
    );
    expect(placedEvents).toHaveLength(1);
    expect(placedEvents[0]!.block.position).toEqual([2, 0, 0]);
    expect(placedEvents[0]!.by_uid).toBe(uid);
    expect(placedEvents[0]!.world).toBe(DEFAULT_WORLD_ID);
    expect(persistedEdits).toHaveLength(1);
    expect(persistedEdits[0]!.kind).toBe("blockPlaced");
  });

  test("a breakBlock input removes the block and broadcasts blockBroken", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0.5, 0, 0.5]);

    const brokenEvents: AnnounceBlockBrokenEvent[] = [];
    // Place on one tick, break on the next
    const afterPlace = gameTick({
      state,
      inputs: [
        {
          type: "placeBlock",
          uid,
          position: [2, 0, 0],
          block_type: "DIRT",
          inventory_slot: 1,
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster(),
      logger,
    });
    const result = gameTick({
      state: afterPlace.state,
      inputs: [
        {
          type: "breakBlock",
          uid,
          position: [2, 0, 0],
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        blockBroken: (e) => brokenEvents.push(e),
      }),
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(getWorldBlock(result.state.blocks, [2, 0, 0])).toBeUndefined();
    expect(brokenEvents).toHaveLength(1);
    expect(brokenEvents[0]!.position).toEqual([2, 0, 0]);
    expect(brokenEvents[0]!.by_uid).toBe(uid);
  });

  test("out-of-reach placements are ignored and produce no events", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0.5, 0, 0.5]);

    const placedEvents: AnnounceBlockPlacedEvent[] = [];
    const result = gameTick({
      state,
      inputs: [
        {
          type: "placeBlock",
          uid,
          position: [50, 0, 0],
          block_type: "STONE",
          inventory_slot: 0,
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        blockPlaced: (e) => placedEvents.push(e),
      }),
      logger,
    });

    expect(getWorldBlock(result.state.blocks, [50, 0, 0])).toBeUndefined();
    expect(placedEvents).toHaveLength(0);
  });
});
