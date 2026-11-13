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
  AnnounceBlockUpdatedEvent,
  AnnounceInventoryUpdatedEvent,
  ChestTransferRequest,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import {
  createWorldBlock,
  getWorldBlock,
  getWorldBlockContents,
  setWorldBlock,
  type BlockCellPosition,
  type TPersistedBlockEdit,
} from "@lorahworld/common/Blocks";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

const CHEST: BlockCellPosition = [2, 0, 0];

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "looter",
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A player on a flat grass chunk beside a chest of arrows, a stick in slot 0. */
function besideChest(uid: string): ILorahworldServerGameState {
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
  state.player_inventories[uid]!.slots[0] = createInventoryItem("tree_stick", 0, 1);
  setWorldBlock(
    state.blocks,
    createWorldBlock("CHEST", CHEST, {
      facing: "west",
      contents: [createInventoryItem("arrow", 0, 12)],
    }),
    server_config.chunk_size,
  );
  return state;
}

function transfer(
  uid: string,
  action: ChestTransferRequest["action"],
  slot?: number,
): ChestTransferRequest {
  return {
    type: "chestTransfer",
    uid,
    position: CHEST,
    action,
    ...(slot !== undefined ? { slot } : {}),
    timestamp: Date.now(),
  };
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

const contentsAt = (state: ILorahworldServerGameState) =>
  getWorldBlockContents(getWorldBlock(state.blocks, CHEST)!)!;

describe("Game tick chest pipeline", () => {
  test("taking from a chest broadcasts and persists its new contents and the inventory", () => {
    const uid = crypto.randomUUID();
    let state = besideChest(uid);
    const updated: AnnounceBlockUpdatedEvent[] = [];
    const inventories: AnnounceInventoryUpdatedEvent[] = [];
    const persisted: TPersistedBlockEdit[] = [];
    state = tick(
      state,
      [transfer(uid, "take", 0)],
      {
        blockUpdated: (e) => updated.push(e),
        inventoryUpdated: (e) => inventories.push(e),
      },
      persisted,
    );
    expect(isValidGameState(state)).toBeTrue();
    expect(contentsAt(state).every((slot) => slot === null)).toBeTrue();
    const arrows = state.player_inventories[uid]!.slots.find(
      (item) => item?.item_type_id === "arrow",
    );
    expect(arrows?.quantity).toBe(12);
    expect(updated).toHaveLength(1);
    expect(updated[0]).toMatchObject({ type: "blockUpdated", by_uid: uid });
    expect(updated[0]!.block).toMatchObject({ block_type: "CHEST", facing: "west" });
    expect(updated[0]!.block.contents?.every((slot) => slot === null)).toBeTrue();
    expect(inventories.some((e) => e.uid === uid)).toBeTrue();
    expect(persisted).toHaveLength(1);
    expect(persisted[0]).toMatchObject({ kind: "blockUpdated", by_uid: uid });
    expect(persisted[0]!.kind === "blockUpdated" && persisted[0]!.block.contents).toEqual(
      updated[0]!.block.contents!,
    );
  });

  test("storing into a chest and taking everything back round-trips the stack", () => {
    const uid = crypto.randomUUID();
    let state = besideChest(uid);
    const persisted: TPersistedBlockEdit[] = [];
    state = tick(state, [transfer(uid, "store", 0)], {}, persisted);
    expect(state.player_inventories[uid]!.slots[0]).toBeNull();
    expect(contentsAt(state).map((item) => item?.item_type_id ?? null).slice(0, 2)).toEqual([
      "arrow",
      "tree_stick",
    ]);
    state = tick(state, [transfer(uid, "take_all")], {}, persisted);
    expect(contentsAt(state).every((slot) => slot === null)).toBeTrue();
    expect(state.player_inventories[uid]!.slots.filter(Boolean)).toHaveLength(2);
    expect(persisted.map((edit) => edit.kind)).toEqual(["blockUpdated", "blockUpdated"]);
  });

  test("a transfer out of reach changes nothing and persists nothing", () => {
    const uid = crypto.randomUUID();
    let state = besideChest(uid);
    state.player_positions[uid]!.position = [40.5, 0, 0.5];
    const persisted: TPersistedBlockEdit[] = [];
    const updated: AnnounceBlockUpdatedEvent[] = [];
    state = tick(
      state,
      [transfer(uid, "take", 0)],
      { blockUpdated: (e) => updated.push(e) },
      persisted,
    );
    expect(contentsAt(state)[0]?.quantity).toBe(12);
    expect(updated).toEqual([]);
    expect(persisted).toEqual([]);
  });
});
