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
  AnnounceBlockPlacedEvent,
  AnnounceBlockUpdatedEvent,
  AnnounceSkillsUpdatedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import {
  createWorldBlock,
  getWorldBlock,
  setWorldBlock,
  type TPersistedBlockEdit,
} from "@lorahworld/common/Blocks";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import {
  FARM_BLOCK_DEFINITIONS,
  getFarmingUpdateIntervalTicks,
} from "@lorahworld/common/Farming";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";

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
      name: "farmer",
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A farmer on a flat grass chunk, a hoe in slot 0 and seeds in slot 1. */
function farmerState(uid: string): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  const id = crypto.randomUUID();
  state.terrain.terrains[id] = {
    type: "terrain",
    id,
    terrain_type: "GRASS",
    geometry_type: "flat",
    width: server_config.chunk_size,
    length: server_config.chunk_size,
    origin: [0, 0, 0],
  };
  state.terrain.chunks["(0,0)"] = [id];
  state.player_positions[uid]!.position = [0.5, 0, 0.5];
  state.player_inventories[uid]!.slots[0] = createInventoryItem("hoe", 0, 1);
  state.player_inventories[uid]!.slots[1] = createInventoryItem("wheat_seeds", 0, 8);
  return state;
}

function tick(
  state: ILorahworldServerGameState,
  inputs: Parameters<typeof gameTick>[0]["inputs"],
  broadcaster: Partial<IGameTickStateBroadcaster> = {},
  persisted: TPersistedBlockEdit[] = [],
): ILorahworldServerGameState {
  return gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster(broadcaster),
    hooks: { onBlockEditsApplied: (edits) => persisted.push(...edits) },
    logger,
  }).state;
}

describe("Game tick farming pipeline", () => {
  test("tilling and sowing broadcast and persist the new blocks", () => {
    const uid = crypto.randomUUID();
    let state = farmerState(uid);
    const placed: AnnounceBlockPlacedEvent[] = [];
    const persisted: TPersistedBlockEdit[] = [];
    state = tick(
      state,
      [
        { type: "tillSoil", uid, position: [2, 0, 0], inventory_slot: 0, timestamp: Date.now() },
        { type: "plantSeed", uid, position: [2, 0, 0], inventory_slot: 1, timestamp: Date.now() },
      ],
      { blockPlaced: (e) => placed.push(e) },
      persisted,
    );
    expect(isValidGameState(state)).toBeTrue();
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toMatchObject({
      block_type: "WHEAT",
      growth_stage: 0,
    });
    expect(placed.map((e) => e.block.block_type)).toEqual(["TILLED_SOIL", "WHEAT"]);
    expect(persisted.map((e) => e.kind)).toEqual(["blockPlaced", "blockPlaced"]);
  });

  test("growth announces and persists each new stage", () => {
    const uid = crypto.randomUUID();
    let state = farmerState(uid);
    setWorldBlock(
      state.blocks,
      createWorldBlock("WHEAT", [3, 0, 0], { growth_stage: 1 }),
      server_config.chunk_size,
    );
    const updated: AnnounceBlockUpdatedEvent[] = [];
    const persisted: TPersistedBlockEdit[] = [];
    const interval = getFarmingUpdateIntervalTicks(server_config.tickrate);
    // Bank all but the last update of the stage, then tick through it
    state.blocks.growth_progress["3,0,0"] =
      FARM_BLOCK_DEFINITIONS.WHEAT.stage_growth_seconds * server_config.tickrate - interval;
    for (let i = 0; i < interval; i++) {
      state = tick(state, [], { blockUpdated: (e) => updated.push(e) }, persisted);
    }
    expect(getWorldBlock(state.blocks, [3, 0, 0])?.growth_stage).toBe(2);
    expect(updated).toHaveLength(1);
    expect(updated[0]).toMatchObject({ type: "blockUpdated", by_uid: null });
    expect(updated[0]!.block.growth_stage).toBe(2);
    expect(persisted).toEqual([expect.objectContaining({ kind: "blockUpdated" })]);
  });

  test("harvesting a full hive resets it and trains botany", () => {
    const uid = crypto.randomUUID();
    let state = farmerState(uid);
    setWorldBlock(
      state.blocks,
      createWorldBlock("BEE_HIVE", [1, 2, 1], { growth_stage: 4 }),
      server_config.chunk_size,
    );
    const updated: AnnounceBlockUpdatedEvent[] = [];
    const skills: AnnounceSkillsUpdatedEvent[] = [];
    state = tick(
      state,
      [{ type: "harvestBlock", uid, position: [1, 2, 1], timestamp: Date.now() }],
      {
        blockUpdated: (e) => updated.push(e),
        skillsUpdated: (e) => skills.push(e),
      },
    );
    expect(getWorldBlock(state.blocks, [1, 2, 1])?.growth_stage).toBe(0);
    expect(updated).toHaveLength(1);
    expect(updated[0]!.by_uid).toBe(uid);
    expect(state.player_skills[uid]?.botany?.experience).toBe(
      FARM_BLOCK_DEFINITIONS.BEE_HIVE.harvest.experience,
    );
    expect(skills.length).toBeGreaterThan(0);
    expect(
      Object.values(state.dropped_items).some((dropped) => dropped.item.item_type_id === "honey"),
    ).toBeTrue();
  });
});
