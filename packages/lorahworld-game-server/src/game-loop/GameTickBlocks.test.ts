import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceBlockBreakingStartedEvent,
  AnnounceBlockBreakingStoppedEvent,
  AnnounceBlockBrokenEvent,
  AnnounceBlockPlacedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import {
  createWorldBlock,
  getWorldBlock,
  setWorldBlock,
  type TPersistedBlockEdit,
} from "@lorahworld/common/Blocks";
import {
  createInventoryItem,
  getBlockBreakSeconds,
  getBlockBreakTicks,
} from "@lorahworld/common/Inventory";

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
    const persistedEdits: TPersistedBlockEdit[] = [];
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

  test("a startBreakingBlock input announces the break, and the block gives way after its hardness in ticks", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0.5, 0, 0.5]);

    const startedEvents: AnnounceBlockBreakingStartedEvent[] = [];
    const brokenEvents: AnnounceBlockBrokenEvent[] = [];
    const persistedEdits: TPersistedBlockEdit[] = [];
    const broadcaster = createNoOpGameTickStateBroadcaster({
      blockBreakingStarted: (e) => startedEvents.push(e),
      blockBroken: (e) => brokenEvents.push(e),
    });
    const hooks = {
      onBlockEditsApplied: (edits: readonly TPersistedBlockEdit[]) =>
        persistedEdits.push(...edits),
    };
    const tick = (
      current: ILorahworldServerGameState,
      inputs: Parameters<typeof gameTick>[0]["inputs"],
    ): ILorahworldServerGameState =>
      gameTick({
        state: current,
        inputs,
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        hooks,
        logger,
      }).state;

    // Place on one tick (from the dirt in slot 1), start breaking on the next
    // — bare-handed, from the empty last hotbar slot
    let current = tick(state, [
      {
        type: "placeBlock",
        uid,
        position: [2, 0, 0],
        block_type: "DIRT",
        inventory_slot: 1,
        timestamp: Date.now(),
      },
    ]);
    persistedEdits.length = 0;
    current = tick(current, [
      {
        type: "startBreakingBlock",
        uid,
        position: [2, 0, 0],
        inventory_slot: 9,
        timestamp: Date.now(),
      },
    ]);
    expect(isValidGameState(current)).toBeTrue();
    expect(startedEvents).toHaveLength(1);
    expect(startedEvents[0]!.position).toEqual([2, 0, 0]);
    expect(startedEvents[0]!.by_uid).toBe(uid);
    expect(startedEvents[0]!.duration_seconds).toBe(
      getBlockBreakSeconds("DIRT", null),
    );
    // Still standing, and nothing to persist yet: the start is broadcast only
    expect(getWorldBlock(current.blocks, [2, 0, 0])).toBeDefined();
    expect(brokenEvents).toHaveLength(0);
    expect(persistedEdits).toHaveLength(0);
    expect(current.block_breaking[uid]?.progress_ticks).toBe(1);

    // Empty ticks (the button held) until the hardness has been mined
    const breakTicks = getBlockBreakTicks("DIRT", null, server_config.tickrate);
    for (let n = 1; n < breakTicks; n++) {
      current = tick(current, []);
    }
    expect(isValidGameState(current)).toBeTrue();
    expect(getWorldBlock(current.blocks, [2, 0, 0])).toBeUndefined();
    expect(current.block_breaking[uid]).toBeUndefined();
    expect(brokenEvents).toHaveLength(1);
    expect(brokenEvents[0]!.position).toEqual([2, 0, 0]);
    expect(brokenEvents[0]!.by_uid).toBe(uid);
    expect(persistedEdits).toHaveLength(1);
    expect(persistedEdits[0]!.kind).toBe("blockBroken");
  });

  test("a stopBreakingBlock input abandons the break and announces it", () => {
    const uid = crypto.randomUUID();
    let state = stateWithSpawnedPlayerAt(uid, [0.5, 0, 0.5]);
    setWorldBlock(
      state.blocks,
      createWorldBlock("STONE", [2, 0, 0]),
      server_config.chunk_size,
    );
    const stoppedEvents: AnnounceBlockBreakingStoppedEvent[] = [];
    const persistedEdits: TPersistedBlockEdit[] = [];
    const broadcaster = createNoOpGameTickStateBroadcaster({
      blockBreakingStopped: (e) => stoppedEvents.push(e),
    });
    const run = (inputs: Parameters<typeof gameTick>[0]["inputs"]): void => {
      state = gameTick({
        state,
        inputs,
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        hooks: {
          onBlockEditsApplied: (edits) => persistedEdits.push(...edits),
        },
        logger,
      }).state;
    };
    run([
      {
        type: "startBreakingBlock",
        uid,
        position: [2, 0, 0],
        inventory_slot: 9,
        timestamp: Date.now(),
      },
    ]);
    run([]);
    run([{ type: "stopBreakingBlock", uid, timestamp: Date.now() }]);
    expect(state.block_breaking[uid]).toBeUndefined();
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeDefined();
    expect(stoppedEvents).toHaveLength(1);
    expect(stoppedEvents[0]!.position).toEqual([2, 0, 0]);
    expect(stoppedEvents[0]!.by_uid).toBe(uid);
    // Neither the start nor the stop touched the database
    expect(persistedEdits).toHaveLength(0);
  });

  test("a zero-hardness decoration breaks the tick mining starts", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayerAt(uid, [0.5, 0, 0.5]);
    setWorldBlock(
      state.blocks,
      createWorldBlock("TALL_GRASS", [2, 0, 0]),
      server_config.chunk_size,
    );
    const startedEvents: AnnounceBlockBreakingStartedEvent[] = [];
    const brokenEvents: AnnounceBlockBrokenEvent[] = [];
    const result = gameTick({
      state,
      inputs: [
        {
          type: "startBreakingBlock",
          uid,
          position: [2, 0, 0],
          inventory_slot: 9,
          timestamp: Date.now(),
        },
      ],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        blockBreakingStarted: (e) => startedEvents.push(e),
        blockBroken: (e) => brokenEvents.push(e),
      }),
      logger,
    });
    expect(getWorldBlock(result.state.blocks, [2, 0, 0])).toBeUndefined();
    expect(startedEvents).toHaveLength(0);
    expect(brokenEvents).toHaveLength(1);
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
