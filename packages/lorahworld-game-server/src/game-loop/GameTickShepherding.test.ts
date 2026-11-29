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
  AnnounceMobStateEvent,
  AnnounceSpawnPointUpdatedEvent,
  AnnouncePlayerEquipmentUpdatedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createWorldBlock, setWorldBlock } from "@lorahworld/common/Blocks";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { getMobTypeDefinition, type ServerMobState } from "@lorahworld/common/Combat";
import { getDyeDefinition } from "@lorahworld/common/Dyes";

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
      name: "shepherd",
      appearance: DefaultCharacterAppearance,
    },
  };
}

function stateWithSpawnedPlayer(uid: string): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = [0.5, 0, 0.5];
  return { ...state, mob_spawning: "no-mobs" };
}

function sheepAt(position: [number, number, number]): ServerMobState {
  const definition = getMobTypeDefinition("sheep");
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id: "sheep",
    variant_id: "white",
    position,
    velocity: [0, 0, 0],
    health: definition.max_health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: 1_000_000,
    wander_idle: true,
  };
}

/** Ticks the state through the game loop, capturing what players are sent. */
function ticker(initial: ILorahworldServerGameState) {
  let state = initial;
  const mobStates: AnnounceMobStateEvent[] = [];
  const spawnPoints: { event: AnnounceSpawnPointUpdatedEvent; to_uid: string }[] = [];
  const equipment: AnnouncePlayerEquipmentUpdatedEvent[] = [];
  const broadcaster = createNoOpGameTickStateBroadcaster({
    mobStateUpdated: (event) => mobStates.push(event),
    spawnPointUpdated: (event, to_uid) => spawnPoints.push({ event, to_uid }),
    playerEquipmentUpdated: (event) => equipment.push(event),
  });
  return {
    mobStates,
    spawnPoints,
    equipment,
    state: () => state,
    tick: (inputs: Parameters<typeof gameTick>[0]["inputs"] = []): void => {
      state = gameTick({
        state,
        inputs,
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        logger,
      }).state;
    },
  };
}

describe("Game tick shepherding", () => {
  test("shearing a sheep through the tick drops wool and every client hears it is shorn", () => {
    const uid = crypto.randomUUID();
    const initial = stateWithSpawnedPlayer(uid);
    const sheep = sheepAt([2, 0, 0.5]);
    initial.mobs[sheep.mob_id] = sheep;
    initial.player_inventories[uid]!.slots[0] = createInventoryItem("shears", 0, 1);
    const run = ticker(initial);
    run.tick([{ type: "shearMob", uid, mob_id: sheep.mob_id, inventory_slot: 0, timestamp: Date.now() }]);
    const state = run.state();
    expect(isValidGameState(state)).toBeTrue();
    const wool = Object.values(state.dropped_items).filter((dropped) => dropped.item.item_type_id === "wool");
    expect(wool).toHaveLength(1);
    const last = run.mobStates.filter((event) => event.mob_id === sheep.mob_id).at(-1);
    expect(last?.shorn).toBeTrue();
  });

  test("a spectator's shears do nothing", () => {
    const uid = crypto.randomUUID();
    const initial = stateWithSpawnedPlayer(uid);
    initial.player_game_modes = { [uid]: "spectator" };
    const sheep = sheepAt([2, 0, 0.5]);
    initial.mobs[sheep.mob_id] = sheep;
    initial.player_inventories[uid]!.slots[0] = createInventoryItem("shears", 0, 1);
    const run = ticker(initial);
    run.tick([{ type: "shearMob", uid, mob_id: sheep.mob_id, inventory_slot: 0, timestamp: Date.now() }]);
    expect(run.state().mobs[sheep.mob_id]?.shorn_until_tick).toBeUndefined();
  });

  test("using a bed tells the sleeper alone their spawn point is set", () => {
    const uid = crypto.randomUUID();
    const initial = stateWithSpawnedPlayer(uid);
    setWorldBlock(initial.blocks, createWorldBlock("BED", [2, 0, 0]), server_config.chunk_size);
    const run = ticker(initial);
    run.tick([{ type: "sleepInBed", uid, position: [2, 0, 0], timestamp: Date.now() }]);
    expect(run.spawnPoints).toEqual([
      {
        to_uid: uid,
        event: expect.objectContaining({ type: "spawnPointUpdated", position: [2, 0, 0], reason: "set" }),
      },
    ]);
    expect(run.state().player_spawn_points?.[uid]).toEqual([{ world_id: DEFAULT_WORLD_ID, cell: [2, 0, 0] }]);
  });

  test("dyeing a worn shirt through the tick redraws it for the world", () => {
    const uid = crypto.randomUUID();
    const initial = stateWithSpawnedPlayer(uid);
    initial.player_inventories[uid]!.slots[4] = createInventoryItem("purple_dye", 0, 1);
    const run = ticker(initial);
    run.tick([
      { type: "dyeItem", uid, dye_slot: 4, target: { kind: "equipment", slot: "torso" }, timestamp: Date.now() },
    ]);
    expect(run.state().player_equipment[uid]!.torso!.color).toBe(getDyeDefinition("purple").color);
    expect(run.equipment.some((event) => event.uid === uid)).toBeTrue();
  });
});
